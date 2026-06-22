import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  OneToOne,
} from 'typeorm';
import { Product } from './product.entity';
import { SkuProfitSummary } from '../../profit/entities/sku-profit-summary.entity';
import { StockThreshold } from '../../settings/entities/stock-threshold.entity';

@Entity('product_variants')
@Index(['productId', 'shopeeModelId'], { unique: true })
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'product_id' })
  productId: string;

  @Column({ name: 'shopee_model_id', type: 'bigint' })
  shopeeModelId: string;

  @Column({ type: 'varchar', nullable: true })
  sku: string | null;

  @Column({ type: 'varchar', nullable: true })
  name: string | null;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  price: number;

  @Column({ name: 'current_stock', default: 0 })
  currentStock: number;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Product, (product) => product.variants)
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @OneToMany(() => SkuProfitSummary, (summary) => summary.variant)
  profitSummaries: SkuProfitSummary[];

  @OneToOne(() => StockThreshold, (threshold) => threshold.variant)
  stockThreshold: StockThreshold;
}
