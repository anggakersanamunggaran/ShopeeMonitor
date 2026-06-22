import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bullmq';
import { Shop } from '../../shops/entities/shop.entity';
import { Order } from '../../orders/entities/order.entity';
import { OrderItem } from '../../orders/entities/order-item.entity';
import { OrderFinancial } from '../../orders/entities/order-financial.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import { ShopsService } from '../../shops/shops.service';
import { ShopeeApiService } from '../../common/services/shopee-api.service';

interface OrderSyncJob {
  shopId: string;
}

@Processor('order-sync')
export class OrderSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderSyncProcessor.name);

  constructor(
    @InjectRepository(Shop)
    private readonly shopRepository: Repository<Shop>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(OrderFinancial)
    private readonly orderFinancialRepository: Repository<OrderFinancial>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    private readonly shopsService: ShopsService,
    private readonly shopeeApiService: ShopeeApiService,
  ) {
    super();
  }

  async process(job: Job<OrderSyncJob>): Promise<void> {
    const { shopId } = job.data;

    this.logger.log(`Processing order sync for shop: ${shopId}`);

    try {
      // Get shop
      const shop = await this.shopRepository.findOne({ where: { id: shopId } });

      if (!shop || !shop.isActive) {
        this.logger.warn(`Shop ${shopId} not found or inactive`);
        return;
      }

      // Refresh token if needed
      const refreshedShop = await this.shopsService.refreshTokenIfNeeded(shop);
      const accessToken = this.shopsService.getDecryptedAccessToken(refreshedShop);

      // Sync orders
      await this.syncOrders(refreshedShop, accessToken);

      this.logger.log(`Successfully synced orders for shop: ${shop.shopName}`);
    } catch (error) {
      this.logger.error(
        `Failed to sync orders for shop ${shopId}`,
        error.stack,
      );
      throw error; // Will trigger retry
    }
  }

  /**
   * Sync orders from Shopee API
   */
  private async syncOrders(shop: Shop, accessToken: string): Promise<void> {
    // Get orders from last 30 days or since last sync
    const timeFrom = shop.lastSyncedAt
      ? Math.floor(shop.lastSyncedAt.getTime() / 1000)
      : Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000);

    const timeTo = Math.floor(Date.now() / 1000);

    const pageSize = 100; // Max allowed by Shopee
    let cursor = '';
    let hasMore = true;

    while (hasMore) {
      // Get order list
      const listResponse = await this.shopeeApiService.callShopApi<{
        order_list: Array<{ order_sn: string }>;
        more: boolean;
        next_cursor: string;
      }>(
        '/api/v2/order/get_order_list',
        accessToken,
        shop.shopeeShopId,
        {
          time_range_field: 'create_time',
          time_from: timeFrom,
          time_to: timeTo,
          page_size: pageSize,
          cursor: cursor || undefined,
          order_status: 'READY_TO_SHIP,PROCESSED,SHIPPED,COMPLETED', // Active orders
        },
      );

      if (!listResponse.order_list || listResponse.order_list.length === 0) {
        break;
      }

      // Get detailed info for orders
      const orderSnList = listResponse.order_list.map((o) => o.order_sn);

      const detailResponse = await this.shopeeApiService.callShopApi<{
        order_list: any[];
      }>(
        '/api/v2/order/get_order_detail',
        accessToken,
        shop.shopeeShopId,
        {
          order_sn_list: orderSnList.join(','),
          response_optional_fields:
            'buyer_user_id,buyer_username,estimated_shipping_fee,recipient_address,actual_shipping_fee,goods_to_declare,note,note_update_time,item_list,pay_time,dropshipper,dropshipper_phone,split_up,buyer_cancel_reason,cancel_by,cancel_reason,actual_shipping_fee_confirmed,buyer_cpf_id,fulfillment_flag,pickup_done_time,package_list,shipping_carrier,payment_method,total_amount,buyer_username,invoice_data,checkout_shipping_carrier,reverse_shipping_fee',
        },
      );

      // Process each order
      for (const shopeeOrder of detailResponse.order_list) {
        await this.upsertOrder(shop.id, shopeeOrder);
      }

      cursor = listResponse.next_cursor;
      hasMore = listResponse.more;

      this.logger.debug(
        `Synced batch of orders for shop ${shop.shopName}, cursor: ${cursor}`,
      );
    }

    // Update shop's last synced timestamp
    await this.shopsService.updateLastSynced(shop.id);
  }

  /**
   * Create or update order, items, and financials
   */
  private async upsertOrder(shopId: string, shopeeOrder: any): Promise<void> {
    const orderSn = shopeeOrder.order_sn;

    // Find or create order
    let order = await this.orderRepository.findOne({
      where: { shopeeOrderSn: orderSn },
    });

    const orderDate = new Date(shopeeOrder.create_time * 1000);
    const deadlineShip = shopeeOrder.ship_by_date
      ? new Date(shopeeOrder.ship_by_date * 1000)
      : null;

    if (!order) {
      order = this.orderRepository.create({
        shopId,
        shopeeOrderSn: orderSn,
        status: shopeeOrder.order_status,
        totalAmount: shopeeOrder.total_amount || 0,
        orderDate,
        deadlineShip,
      });
    } else {
      order.status = shopeeOrder.order_status;
      order.totalAmount = shopeeOrder.total_amount || 0;
      order.deadlineShip = deadlineShip;
    }

    order = await this.orderRepository.save(order);

    // Process order items
    if (shopeeOrder.item_list && shopeeOrder.item_list.length > 0) {
      for (const item of shopeeOrder.item_list) {
        await this.upsertOrderItem(order.id, shopId, item);
      }
    }

    // Process financial data
    await this.upsertOrderFinancial(order.id, shopeeOrder);
  }

  /**
   * Create or update order item
   */
  private async upsertOrderItem(
    orderId: string,
    shopId: string,
    item: any,
  ): Promise<void> {
    const shopeeItemId = item.item_id.toString();
    const shopeeModelId = item.model_id.toString();

    // Try to find matching variant
    const variant = await this.variantRepository.findOne({
      where: { shopeeModelId },
      relations: ['product'],
    });

    // Find existing order item
    let orderItem = await this.orderItemRepository.findOne({
      where: {
        orderId,
        shopeeItemId,
        shopeeModelId,
      },
    });

    const itemPrice = item.model_original_price
      ? item.model_original_price / 100000
      : 0;
    const discountedPrice = item.model_discounted_price
      ? item.model_discounted_price / 100000
      : itemPrice;

    if (!orderItem) {
      orderItem = this.orderItemRepository.create({
        orderId,
        variantId: variant?.id || null,
        shopeeItemId,
        shopeeModelId,
        itemName: item.item_name,
        sku: item.model_sku || null,
        quantity: item.model_quantity_purchased,
        itemPrice,
        discountedPrice,
      });
    } else {
      orderItem.variantId = variant?.id || orderItem.variantId;
      orderItem.itemName = item.item_name;
      orderItem.sku = item.model_sku || orderItem.sku;
      orderItem.quantity = item.model_quantity_purchased;
      orderItem.itemPrice = itemPrice;
      orderItem.discountedPrice = discountedPrice;
    }

    await this.orderItemRepository.save(orderItem);
  }

  /**
   * Create or update order financial data
   */
  private async upsertOrderFinancial(
    orderId: string,
    shopeeOrder: any,
  ): Promise<void> {
    // Find existing financial record
    let financial = await this.orderFinancialRepository.findOne({
      where: { orderId },
    });

    // Calculate financials
    const grossRevenue = shopeeOrder.total_amount || 0;

    // Shopee fees (these come from income details API in production)
    // For now, estimate: commission ~2-5%, service fee varies
    const commissionFee = grossRevenue * 0.03; // 3% estimate
    const serviceFee = grossRevenue * 0.01; // 1% estimate
    const amsCommission = 0; // AMS ads cost (if applicable)

    const totalDeductions = commissionFee + serviceFee + amsCommission;
    const netProfit = grossRevenue - totalDeductions;
    const marginPercent =
      grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0;

    if (!financial) {
      financial = this.orderFinancialRepository.create({
        orderId,
        grossRevenue,
        commissionFee,
        serviceFee,
        amsCommission,
        totalDeductions,
        netProfit,
        marginPercent,
      });
    } else {
      financial.grossRevenue = grossRevenue;
      financial.commissionFee = commissionFee;
      financial.serviceFee = serviceFee;
      financial.amsCommission = amsCommission;
      financial.totalDeductions = totalDeductions;
      financial.netProfit = netProfit;
      financial.marginPercent = marginPercent;
    }

    await this.orderFinancialRepository.save(financial);
  }
}
