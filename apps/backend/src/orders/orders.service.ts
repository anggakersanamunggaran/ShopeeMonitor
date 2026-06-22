import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { OrderFinancial } from './entities/order-financial.entity';
import { OrderQueryDto } from './dto/order-query.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(OrderFinancial)
    private readonly orderFinancialRepository: Repository<OrderFinancial>,
  ) {}

  /**
   * Get orders with pagination and filters
   */
  async findAll(userId: string, query: OrderQueryDto) {
    const { page = 1, limit = 20, shopId, status, startDate, endDate, search } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('order.financials', 'financials')
      .leftJoin('order.shop', 'shop')
      .where('shop.userId = :userId', { userId });

    if (shopId) {
      queryBuilder.andWhere('order.shopId = :shopId', { shopId });
    }

    if (status) {
      queryBuilder.andWhere('order.status = :status', { status });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('order.orderDate BETWEEN :startDate AND :endDate', {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });
    } else if (startDate) {
      queryBuilder.andWhere('order.orderDate >= :startDate', {
        startDate: new Date(startDate),
      });
    } else if (endDate) {
      queryBuilder.andWhere('order.orderDate <= :endDate', {
        endDate: new Date(endDate),
      });
    }

    if (search) {
      queryBuilder.andWhere('order.shopeeOrderSn ILIKE :search', {
        search: `%${search}%`,
      });
    }

    const [orders, total] = await queryBuilder
      .orderBy('order.orderDate', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get order by ID (check ownership)
   */
  async findOne(id: string, userId: string) {
    return this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoinAndSelect('order.financials', 'financials')
      .leftJoinAndSelect('items.variant', 'variant')
      .leftJoinAndSelect('variant.product', 'product')
      .leftJoin('order.shop', 'shop')
      .where('order.id = :id', { id })
      .andWhere('shop.userId = :userId', { userId })
      .getOne();
  }

  /**
   * Get orders requiring attention (deadline soon)
   */
  async findRequiringAttention(userId: string) {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    return this.orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.items', 'items')
      .leftJoin('order.shop', 'shop')
      .where('shop.userId = :userId', { userId })
      .andWhere('order.status = :status', { status: 'READY_TO_SHIP' })
      .andWhere('order.deadlineShip BETWEEN :now AND :in24Hours', {
        now,
        in24Hours,
      })
      .orderBy('order.deadlineShip', 'ASC')
      .limit(50)
      .getMany();
  }

  /**
   * Get order statistics
   */
  async getStatistics(userId: string, shopId?: string) {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.shop', 'shop')
      .leftJoin('order.financials', 'financials')
      .where('shop.userId = :userId', { userId });

    if (shopId) {
      queryBuilder.andWhere('order.shopId = :shopId', { shopId });
    }

    // Last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    queryBuilder.andWhere('order.orderDate >= :thirtyDaysAgo', { thirtyDaysAgo });

    const orders = await queryBuilder
      .leftJoinAndSelect('order.financials', 'financials2')
      .getMany();

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce(
      (sum, order) => sum + (order.financials?.grossRevenue || 0),
      0,
    );
    const totalProfit = orders.reduce(
      (sum, order) => sum + (order.financials?.netProfit || 0),
      0,
    );

    return {
      totalOrders,
      totalRevenue,
      totalProfit,
      averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      profitMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
    };
  }
}
