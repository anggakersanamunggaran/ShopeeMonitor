import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { ProductQueryDto } from './dto/product-query.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
  ) {}

  /**
   * Get products with pagination and filters
   */
  async findAll(userId: string, query: ProductQueryDto) {
    const { page = 1, limit = 20, shopId, search, status } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.variants', 'variants')
      .leftJoin('product.shop', 'shop')
      .where('shop.userId = :userId', { userId });

    if (shopId) {
      queryBuilder.andWhere('product.shopId = :shopId', { shopId });
    }

    if (search) {
      queryBuilder.andWhere('product.name ILIKE :search', {
        search: `%${search}%`,
      });
    }

    if (status) {
      queryBuilder.andWhere('product.status = :status', { status });
    }

    const [products, total] = await queryBuilder
      .orderBy('product.updatedAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get product by ID (check ownership)
   */
  async findOne(id: string, userId: string) {
    return this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.variants', 'variants')
      .leftJoin('product.shop', 'shop')
      .where('product.id = :id', { id })
      .andWhere('shop.userId = :userId', { userId })
      .getOne();
  }

  /**
   * Get low stock products
   */
  async findLowStock(userId: string, threshold: number = 10) {
    const variants = await this.variantRepository
      .createQueryBuilder('variant')
      .leftJoinAndSelect('variant.product', 'product')
      .leftJoin('product.shop', 'shop')
      .where('shop.userId = :userId', { userId })
      .andWhere('variant.currentStock <= :threshold', { threshold })
      .andWhere('product.status = :status', { status: 'NORMAL' })
      .orderBy('variant.currentStock', 'ASC')
      .limit(50)
      .getMany();

    return variants;
  }
}
