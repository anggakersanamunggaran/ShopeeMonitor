import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Order } from './order.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id' })
  orderId: string;

  @Column({ name: 'variant_id', type: 'uuid', nullable: true })
  variantId: string | null;

  @Column({ name: 'shopee_item_id', type: 'bigint' })
  shopeeItemId: string;

  @Column({ name: 'shopee_model_id', type: 'bigint' })
  shopeeModelId: string;

  @Column({ name: 'item_name', type: 'varchar' })
  itemName: string;

  @Column({ type: 'varchar', nullable: true })
  sku: string | null;

  @Column()
  quantity: number;

  @Column({ name: 'item_price', type: 'decimal', precision: 15, scale: 2 })
  itemPrice: number;

  @Column({ name: 'discounted_price', type: 'decimal', precision: 15, scale: 2 })
  discountedPrice: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Order, (order) => order.items)
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @ManyToOne(() => ProductVariant)
  @JoinColumn({ name: 'variant_id' })
  variant: ProductVariant;
}
