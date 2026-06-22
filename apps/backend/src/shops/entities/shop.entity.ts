import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Product } from '../../products/entities/product.entity';
import { Order } from '../../orders/entities/order.entity';
import { SkuProfitSummary } from '../../profit/entities/sku-profit-summary.entity';

@Entity('shops')
export class Shop {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'shopee_shop_id', type: 'bigint', unique: true })
  shopeeShopId: string;

  @Column({ name: 'shop_name' })
  shopName: string;

  @Column({ name: 'access_token', type: 'text' })
  accessToken: string; // Encrypted AES-256

  @Column({ name: 'refresh_token', type: 'text' })
  refreshToken: string; // Encrypted AES-256

  @Column({ name: 'token_expires_at', type: 'timestamptz', nullable: true })
  tokenExpiresAt: Date;

  @Column({ name: 'last_synced_at', type: 'timestamptz', nullable: true })
  lastSyncedAt: Date;

  @Column({ name: 'last_synced_order_sn', nullable: true })
  lastSyncedOrderSn: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.shops)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => Product, (product) => product.shop)
  products: Product[];

  @OneToMany(() => Order, (order) => order.shop)
  orders: Order[];

  @OneToMany(() => SkuProfitSummary, (summary) => summary.shop)
  profitSummaries: SkuProfitSummary[];
}
