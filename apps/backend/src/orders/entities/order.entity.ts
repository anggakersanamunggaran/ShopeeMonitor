import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  OneToOne,
  Index,
} from 'typeorm';
import { Shop } from '../../shops/entities/shop.entity';
import { OrderItem } from './order-item.entity';
import { OrderFinancial } from './order-financial.entity';

@Entity('orders')
@Index(['shopId', 'orderDate'])
@Index(['deadlineShip'])
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'shop_id' })
  shopId: string;

  @Column({ name: 'shopee_order_sn', unique: true })
  shopeeOrderSn: string;

  @Column()
  status: string;

  @Column({ name: 'total_amount', type: 'decimal', precision: 15, scale: 2 })
  totalAmount: number;

  @Column({ name: 'order_date', type: 'timestamptz' })
  orderDate: Date;

  @Column({ name: 'deadline_ship', type: 'timestamptz', nullable: true })
  deadlineShip: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Shop, (shop) => shop.orders)
  @JoinColumn({ name: 'shop_id' })
  shop: Shop;

  @OneToMany(() => OrderItem, (item) => item.order)
  items: OrderItem[];

  @OneToOne(() => OrderFinancial, (financial) => financial.order)
  financials: OrderFinancial;
}
