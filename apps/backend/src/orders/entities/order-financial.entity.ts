import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Order } from './order.entity';

@Entity('order_financials')
export class OrderFinancial {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id', unique: true })
  orderId: string;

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

  @CreateDateColumn({ name: 'synced_at' })
  syncedAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => Order, (order) => order.financials)
  @JoinColumn({ name: 'order_id' })
  order: Order;
}
