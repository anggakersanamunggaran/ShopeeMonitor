import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ProductVariant } from '../../products/entities/product-variant.entity';

@Entity('stock_thresholds')
export class StockThreshold {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'variant_id', unique: true })
  variantId: string;

  @Column({ name: 'min_stock', default: 5 })
  minStock: number;

  @Column({ name: 'last_notified_at', type: 'timestamptz', nullable: true })
  lastNotifiedAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToOne(() => ProductVariant, (variant) => variant.stockThreshold)
  @JoinColumn({ name: 'variant_id' })
  variant: ProductVariant;
}
