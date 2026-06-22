import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Shop } from '../../shops/entities/shop.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';

@Entity('sku_profit_summary')
@Index(['shopId', 'variantId', 'periodDate'], { unique: true })
@Index(['periodDate'])
@Index(['adStatus'])
export class SkuProfitSummary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'shop_id' })
  shopId: string;

  @Column({ name: 'variant_id' })
  variantId: string;

  @Column({ name: 'period_date', type: 'date' })
  periodDate: Date;

  @Column({ name: 'qty_sold', default: 0 })
  qtySold: number;

  @Column({ name: 'gross_revenue', type: 'decimal', precision: 15, scale: 2 })
  grossRevenue: number;

  @Column({ name: 'commission_fee', type: 'decimal', precision: 15, scale: 2 })
  commissionFee: number;

  @Column({ name: 'service_fee', type: 'decimal', precision: 15, scale: 2 })
  serviceFee: number;

  @Column({ name: 'ams_commission', type: 'decimal', precision: 15, scale: 2 })
  amsCommission: number;

  @Column({ name: 'total_deductions', type: 'decimal', precision: 15, scale: 2 })
  totalDeductions: number;

  @Column({ name: 'net_profit', type: 'decimal', precision: 15, scale: 2 })
  netProfit: number;

  @Column({ name: 'margin_percent', type: 'decimal', precision: 5, scale: 2 })
  marginPercent: number;

  @Column({ name: 'ad_status' })
  adStatus: string; // PROFITABLE | BREAK_EVEN | LOSS

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Shop, (shop) => shop.profitSummaries)
  @JoinColumn({ name: 'shop_id' })
  shop: Shop;

  @ManyToOne(() => ProductVariant, (variant) => variant.profitSummaries)
  @JoinColumn({ name: 'variant_id' })
  variant: ProductVariant;
}
