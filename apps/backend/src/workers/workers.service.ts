import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ShopsService } from '../shops/shops.service';

@Injectable()
export class WorkersService implements OnModuleInit {
  private readonly logger = new Logger(WorkersService.name);

  constructor(
    @InjectQueue('product-sync') private productSyncQueue: Queue,
    @InjectQueue('order-sync') private orderSyncQueue: Queue,
    private readonly shopsService: ShopsService,
  ) {}

  async onModuleInit() {
    this.logger.log('Workers service initialized');

    // Queue initial sync jobs for all active shops
    await this.queueInitialSync();
  }

  /**
   * Queue initial sync for all active shops
   */
  private async queueInitialSync(): Promise<void> {
    const shops = await this.shopsService.getActiveShops();

    for (const shop of shops) {
      await this.queueProductSync(shop.id);
      await this.queueOrderSync(shop.id);
    }

    this.logger.log(`Queued initial sync for ${shops.length} shops`);
  }

  /**
   * Queue product sync job
   */
  async queueProductSync(shopId: string): Promise<void> {
    await this.productSyncQueue.add(
      'sync-products',
      { shopId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000, // 5 seconds
        },
        removeOnComplete: 100, // Keep last 100 completed jobs
        removeOnFail: 500, // Keep last 500 failed jobs
      },
    );

    this.logger.debug(`Queued product sync for shop: ${shopId}`);
  }

  /**
   * Queue order sync job
   */
  async queueOrderSync(shopId: string): Promise<void> {
    await this.orderSyncQueue.add(
      'sync-orders',
      { shopId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    );

    this.logger.debug(`Queued order sync for shop: ${shopId}`);
  }

  /**
   * Cron: Sync products daily at 2 AM
   */
  @Cron('0 2 * * *', {
    name: 'daily-product-sync',
    timeZone: 'Asia/Jakarta',
  })
  async scheduledProductSync() {
    this.logger.log('Running scheduled product sync');

    const shops = await this.shopsService.getActiveShops();

    for (const shop of shops) {
      await this.queueProductSync(shop.id);
    }

    this.logger.log(`Scheduled product sync for ${shops.length} shops`);
  }

  /**
   * Cron: Sync orders every 5 minutes
   */
  @Cron(CronExpression.EVERY_5_MINUTES, {
    name: 'frequent-order-sync',
  })
  async scheduledOrderSync() {
    this.logger.log('Running scheduled order sync');

    const shops = await this.shopsService.getActiveShops();

    for (const shop of shops) {
      await this.queueOrderSync(shop.id);
    }

    this.logger.log(`Scheduled order sync for ${shops.length} shops`);
  }

  /**
   * Manually trigger sync for a specific shop
   */
  async triggerManualSync(shopId: string): Promise<void> {
    await this.queueProductSync(shopId);
    await this.queueOrderSync(shopId);

    this.logger.log(`Manually triggered sync for shop: ${shopId}`);
  }
}
