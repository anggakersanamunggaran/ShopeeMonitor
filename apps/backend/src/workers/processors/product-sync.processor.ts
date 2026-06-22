import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bullmq';
import { Shop } from '../../shops/entities/shop.entity';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import { ShopsService } from '../../shops/shops.service';
import { ShopeeApiService } from '../../common/services/shopee-api.service';

interface ProductSyncJob {
  shopId: string;
}

interface ShopeeProductItem {
  item_id: number;
  item_name: string;
  category_id: number;
  item_status: string;
  item_sku?: string;
  price_info?: Array<{
    model_id: number;
    original_price: number;
    current_price: number;
  }>;
  stock_info?: Array<{
    model_id: number;
    current_stock: number;
  }>;
}

interface ShopeeProductModel {
  model_id: number;
  model_name: string | null;
  model_sku: string | null;
  tier_index?: number[];
  price_info?: {
    original_price: number;
    current_price: number;
  };
  stock_info?: {
    current_stock: number;
  };
}

@Processor('product-sync')
export class ProductSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(ProductSyncProcessor.name);

  constructor(
    @InjectRepository(Shop)
    private readonly shopRepository: Repository<Shop>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    private readonly shopsService: ShopsService,
    private readonly shopeeApiService: ShopeeApiService,
  ) {
    super();
  }

  async process(job: Job<ProductSyncJob>): Promise<void> {
    const { shopId } = job.data;

    this.logger.log(`Processing product sync for shop: ${shopId}`);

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

      // Sync products
      await this.syncProducts(refreshedShop, accessToken);

      // Update last synced timestamp
      await this.shopsService.updateLastSynced(shopId);

      this.logger.log(`Successfully synced products for shop: ${shop.shopName}`);
    } catch (error) {
      this.logger.error(
        `Failed to sync products for shop ${shopId}`,
        error.stack,
      );
      throw error; // Will trigger retry
    }
  }

  /**
   * Sync products from Shopee API
   */
  private async syncProducts(shop: Shop, accessToken: string): Promise<void> {
    let offset = 0;
    const pageSize = 50; // Shopee API limit
    let hasMore = true;

    while (hasMore) {
      // Get product list
      const listResponse = await this.shopeeApiService.callShopApi<{
        item: ShopeeProductItem[];
        total_count: number;
        has_next_page: boolean;
      }>(
        '/api/v2/product/get_item_list',
        accessToken,
        shop.shopeeShopId,
        {
          offset,
          page_size: pageSize,
          item_status: 'NORMAL', // Only active products
        },
      );

      if (!listResponse.item || listResponse.item.length === 0) {
        break;
      }

      // Get detailed info for each product
      const itemIds = listResponse.item.map((item) => item.item_id);

      const detailResponse = await this.shopeeApiService.callShopApi<{
        item_list: Array<{
          item_id: number;
          item_name: string;
          category_id: number;
          item_status: string;
          item_sku: string;
          model: ShopeeProductModel[];
        }>;
      }>(
        '/api/v2/product/get_item_base_info',
        accessToken,
        shop.shopeeShopId,
        {
          item_id_list: itemIds.join(','),
          need_tax_info: false,
          need_complaint_policy: false,
        },
      );

      // Process each product
      for (const shopeeProduct of detailResponse.item_list) {
        await this.upsertProduct(shop.id, shopeeProduct);
      }

      offset += pageSize;
      hasMore = listResponse.has_next_page;

      this.logger.debug(`Synced ${offset} products for shop ${shop.shopName}`);
    }
  }

  /**
   * Create or update product and variants
   */
  private async upsertProduct(
    shopId: string,
    shopeeProduct: any,
  ): Promise<void> {
    const shopeeItemId = shopeeProduct.item_id.toString();

    // Find or create product
    let product = await this.productRepository.findOne({
      where: { shopId, shopeeItemId },
    });

    if (!product) {
      product = this.productRepository.create({
        shopId,
        shopeeItemId,
        name: shopeeProduct.item_name,
        category: shopeeProduct.category_id?.toString() || null,
        status: shopeeProduct.item_status,
      });
    } else {
      product.name = shopeeProduct.item_name;
      product.status = shopeeProduct.item_status;
    }

    product = await this.productRepository.save(product);

    // Process variants (models)
    if (shopeeProduct.model && shopeeProduct.model.length > 0) {
      for (const model of shopeeProduct.model) {
        await this.upsertVariant(product.id, model);
      }
    } else {
      // Single variant product
      await this.upsertVariant(product.id, {
        model_id: shopeeProduct.item_id,
        model_name: null,
        model_sku: shopeeProduct.item_sku || null,
        price_info: shopeeProduct.price_info?.[0],
        stock_info: shopeeProduct.stock_info?.[0],
      });
    }
  }

  /**
   * Create or update product variant
   */
  private async upsertVariant(
    productId: string,
    model: ShopeeProductModel,
  ): Promise<void> {
    const shopeeModelId = model.model_id.toString();

    let variant = await this.variantRepository.findOne({
      where: { productId, shopeeModelId },
    });

    const price = model.price_info?.current_price
      ? model.price_info.current_price / 100000 // Shopee returns price in cents * 1000
      : 0;

    const stock = model.stock_info?.current_stock || 0;

    if (!variant) {
      variant = this.variantRepository.create({
        productId,
        shopeeModelId,
        sku: model.model_sku || null,
        name: model.model_name || null,
        price,
        currentStock: stock,
      });
    } else {
      variant.sku = model.model_sku || variant.sku;
      variant.name = model.model_name || variant.name;
      variant.price = price;
      variant.currentStock = stock;
    }

    await this.variantRepository.save(variant);
  }
}
