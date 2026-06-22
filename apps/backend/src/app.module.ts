import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { DatabaseConfig } from './config/database.config';
import { RedisConfig } from './config/redis.config';
import { CommonModule } from './common/common.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ShopsModule } from './shops/shops.module';
import { WorkersModule } from './workers/workers.module';
import { OrdersModule } from './orders/orders.module';
import { ProductsModule } from './products/products.module';
import { ProfitModule } from './profit/profit.module';
// import { NotificationsModule } from './notifications/notifications.module'; // TODO: Implement
// import { SettingsModule } from './settings/settings.module'; // TODO: Implement

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Database
    TypeOrmModule.forRootAsync({
      useClass: DatabaseConfig,
    }),

    // Redis & BullMQ
    BullModule.forRootAsync({
      useClass: RedisConfig,
    }),

    // Common services (global)
    CommonModule,

    // Feature modules
    AuthModule,
    UsersModule,
    ShopsModule,
    WorkersModule,
    OrdersModule,
    ProductsModule,
    ProfitModule,
    // NotificationsModule, // TODO: Implement
    // SettingsModule, // TODO: Implement
  ],
})
export class AppModule {}
