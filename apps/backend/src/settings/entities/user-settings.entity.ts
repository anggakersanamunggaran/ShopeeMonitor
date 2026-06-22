import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('user_settings')
export class UserSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @Column({
    name: 'profitable_threshold',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 20.0,
  })
  profitableThreshold: number;

  @Column({ name: 'notify_stock_low', default: true })
  notifyStockLow: boolean;

  @Column({ name: 'notify_new_order', default: true })
  notifyNewOrder: boolean;

  @Column({ name: 'notify_email', default: false })
  notifyEmail: boolean;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.settings)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
