import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { Shop } from '../shops/entities/shop.entity';
import { Product } from '../products/entities/product.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { OrderFinancial } from '../orders/entities/order-financial.entity';
import { ShopsModule } from '../shops/shops.module';
import { ProductSyncProcessor } from './processors/product-sync.processor';
import { OrderSyncProcessor } from './processors/order-sync.processor';
import { WorkersService } from './workers.service';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([
      Shop,
      Product,
      ProductVariant,
      Order,
      OrderItem,
      OrderFinancial,
    ]),
    BullModule.registerQueue(
      {
        name: 'product-sync',
      },
      {
        name: 'order-sync',
      },
    ),
    ShopsModule,
  ],
  providers: [WorkersService, ProductSyncProcessor, OrderSyncProcessor],
  exports: [WorkersService],
})
export class WorkersModule {}
