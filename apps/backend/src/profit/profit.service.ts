import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SkuProfitSummary } from './entities/sku-profit-summary.entity';
import { ProfitQueryDto } from './dto/profit-query.dto';

@Injectable()
export class ProfitService {
  constructor(
    @InjectRepository(SkuProfitSummary)
    private readonly profitSummaryRepository: Repository<SkuProfitSummary>,
  ) {}

  /**
   * Get profit summary by SKU with pagination
   */
  async findBySku(userId: string, query: ProfitQueryDto) {
    const { page = 1, limit = 20, shopId, startDate, endDate, adStatus } = query;
    const skip = (page - 1) * limit;

    const queryBuilder = this.profitSummaryRepository
      .createQueryBuilder('summary')
      .leftJoinAndSelect('summary.variant', 'variant')
      .leftJoinAndSelect('variant.product', 'product')
      .leftJoin('summary.shop', 'shop')
      .where('shop.userId = :userId', { userId });

    if (shopId) {
      queryBuilder.andWhere('summary.shopId = :shopId', { shopId });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere('summary.periodDate BETWEEN :startDate AND :endDate', {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });
    } else if (startDate) {
      queryBuilder.andWhere('summary.periodDate >= :startDate', {
        startDate: new Date(startDate),
      });
    } else if (endDate) {
      queryBuilder.andWhere('summary.periodDate <= :endDate', {
        endDate: new Date(endDate),
      });
    }

    if (adStatus) {
      queryBuilder.andWhere('summary.adStatus = :adStatus', { adStatus });
    }

    // Group by variant and sum metrics
    queryBuilder
      .addSelect('SUM(summary.qtySold)', 'totalQtySold')
      .addSelect('SUM(summary.grossRevenue)', 'totalGrossRevenue')
      .addSelect('SUM(summary.commissionFee)', 'totalCommissionFee')
      .addSelect('SUM(summary.serviceFee)', 'totalServiceFee')
      .addSelect('SUM(summary.amsCommission)', 'totalAmsCommission')
      .addSelect('SUM(summary.totalDeductions)', 'totalDeductions')
      .addSelect('SUM(summary.netProfit)', 'totalNetProfit')
      .addSelect(
        'CASE WHEN SUM(summary.grossRevenue) > 0 THEN (SUM(summary.netProfit) / SUM(summary.grossRevenue)) * 100 ELSE 0 END',
        'avgMarginPercent',
      )
      .groupBy('summary.variantId')
      .addGroupBy('variant.id')
      .addGroupBy('product.id')
      .orderBy('totalNetProfit', 'DESC');

    const [summaries, total] = await queryBuilder
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: summaries,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get overall profit summary
   */
  async getSummary(userId: string, shopId?: string, days: number = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const queryBuilder = this.profitSummaryRepository
      .createQueryBuilder('summary')
      .leftJoin('summary.shop', 'shop')
      .where('shop.userId = :userId', { userId })
      .andWhere('summary.periodDate >= :startDate', { startDate });

    if (shopId) {
      queryBuilder.andWhere('summary.shopId = :shopId', { shopId });
    }

    const result = await queryBuilder
      .select('SUM(summary.qtySold)', 'totalQtySold')
      .addSelect('SUM(summary.grossRevenue)', 'totalGrossRevenue')
      .addSelect('SUM(summary.commissionFee)', 'totalCommissionFee')
      .addSelect('SUM(summary.serviceFee)', 'totalServiceFee')
      .addSelect('SUM(summary.amsCommission)', 'totalAmsCommission')
      .addSelect('SUM(summary.totalDeductions)', 'totalDeductions')
      .addSelect('SUM(summary.netProfit)', 'totalNetProfit')
      .getRawOne();

    const totalGrossRevenue = parseFloat(result.totalGrossRevenue || 0);
    const totalNetProfit = parseFloat(result.totalNetProfit || 0);
    const avgMarginPercent =
      totalGrossRevenue > 0 ? (totalNetProfit / totalGrossRevenue) * 100 : 0;

    // Get ad status breakdown
    const adStatusBreakdown = await queryBuilder
      .clone()
      .select('summary.adStatus', 'adStatus')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(summary.netProfit)', 'totalProfit')
      .groupBy('summary.adStatus')
      .getRawMany();

    return {
      totalQtySold: parseInt(result.totalQtySold || 0),
      totalGrossRevenue,
      totalCommissionFee: parseFloat(result.totalCommissionFee || 0),
      totalServiceFee: parseFloat(result.totalServiceFee || 0),
      totalAmsCommission: parseFloat(result.totalAmsCommission || 0),
      totalDeductions: parseFloat(result.totalDeductions || 0),
      totalNetProfit,
      avgMarginPercent,
      adStatusBreakdown: adStatusBreakdown.map((item) => ({
        adStatus: item.adStatus,
        count: parseInt(item.count),
        totalProfit: parseFloat(item.totalProfit || 0),
      })),
    };
  }

  /**
   * Get top performing SKUs
   */
  async getTopPerformers(userId: string, limit: number = 10, shopId?: string) {
    const queryBuilder = this.profitSummaryRepository
      .createQueryBuilder('summary')
      .leftJoinAndSelect('summary.variant', 'variant')
      .leftJoinAndSelect('variant.product', 'product')
      .leftJoin('summary.shop', 'shop')
      .where('shop.userId = :userId', { userId });

    if (shopId) {
      queryBuilder.andWhere('summary.shopId = :shopId', { shopId });
    }

    // Last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    queryBuilder.andWhere('summary.periodDate >= :thirtyDaysAgo', { thirtyDaysAgo });

    return queryBuilder
      .select('summary.variantId', 'variantId')
      .addSelect('variant.sku', 'sku')
      .addSelect('variant.name', 'variantName')
      .addSelect('product.name', 'productName')
      .addSelect('SUM(summary.qtySold)', 'totalQtySold')
      .addSelect('SUM(summary.grossRevenue)', 'totalGrossRevenue')
      .addSelect('SUM(summary.netProfit)', 'totalNetProfit')
      .addSelect(
        'CASE WHEN SUM(summary.grossRevenue) > 0 THEN (SUM(summary.netProfit) / SUM(summary.grossRevenue)) * 100 ELSE 0 END',
        'avgMarginPercent',
      )
      .groupBy('summary.variantId')
      .addGroupBy('variant.id')
      .addGroupBy('product.id')
      .orderBy('totalNetProfit', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  /**
   * Get worst performing SKUs
   */
  async getWorstPerformers(userId: string, limit: number = 10, shopId?: string) {
    const queryBuilder = this.profitSummaryRepository
      .createQueryBuilder('summary')
      .leftJoinAndSelect('summary.variant', 'variant')
      .leftJoinAndSelect('variant.product', 'product')
      .leftJoin('summary.shop', 'shop')
      .where('shop.userId = :userId', { userId });

    if (shopId) {
      queryBuilder.andWhere('summary.shopId = :shopId', { shopId });
    }

    // Last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    queryBuilder.andWhere('summary.periodDate >= :thirtyDaysAgo', { thirtyDaysAgo });

    return queryBuilder
      .select('summary.variantId', 'variantId')
      .addSelect('variant.sku', 'sku')
      .addSelect('variant.name', 'variantName')
      .addSelect('product.name', 'productName')
      .addSelect('SUM(summary.qtySold)', 'totalQtySold')
      .addSelect('SUM(summary.grossRevenue)', 'totalGrossRevenue')
      .addSelect('SUM(summary.netProfit)', 'totalNetProfit')
      .addSelect(
        'CASE WHEN SUM(summary.grossRevenue) > 0 THEN (SUM(summary.netProfit) / SUM(summary.grossRevenue)) * 100 ELSE 0 END',
        'avgMarginPercent',
      )
      .groupBy('summary.variantId')
      .addGroupBy('variant.id')
      .addGroupBy('product.id')
      .orderBy('totalNetProfit', 'ASC')
      .limit(limit)
      .getRawMany();
  }
}
