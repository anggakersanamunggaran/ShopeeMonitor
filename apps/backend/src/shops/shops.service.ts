import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shop } from './entities/shop.entity';
import { ShopeeApiService } from '../common/services/shopee-api.service';
import { EncryptionService } from '../common/services/encryption.service';

@Injectable()
export class ShopsService {
  private readonly logger = new Logger(ShopsService.name);

  constructor(
    @InjectRepository(Shop)
    private readonly shopRepository: Repository<Shop>,
    private readonly shopeeApiService: ShopeeApiService,
    private readonly encryptionService: EncryptionService,
  ) {}

  /**
   * Find shop by ID
   */
  async findById(id: string): Promise<Shop> {
    const shop = await this.shopRepository.findOne({ where: { id } });

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    return shop;
  }

  /**
   * Find all shops for a user
   */
  async findByUserId(userId: string): Promise<Shop[]> {
    return this.shopRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find shop by Shopee shop ID
   */
  async findByShopeeShopId(shopeeShopId: string): Promise<Shop | null> {
    return this.shopRepository.findOne({ where: { shopeeShopId } });
  }

  /**
   * Create or update shop after OAuth
   */
  async createOrUpdateFromOAuth(
    userId: string,
    shopeeShopId: string,
    shopName: string,
    accessToken: string,
    refreshToken: string,
    expiresIn: number,
  ): Promise<Shop> {
    // Encrypt tokens
    const encryptedAccessToken = this.encryptionService.encrypt(accessToken);
    const encryptedRefreshToken = this.encryptionService.encrypt(refreshToken);

    // Calculate token expiry
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

    // Check if shop already exists
    let shop = await this.findByShopeeShopId(shopeeShopId);

    if (shop) {
      // Update existing shop
      shop.userId = userId; // User might have changed
      shop.shopName = shopName;
      shop.accessToken = encryptedAccessToken;
      shop.refreshToken = encryptedRefreshToken;
      shop.tokenExpiresAt = tokenExpiresAt;
      shop.isActive = true;

      this.logger.log(`Updated shop: ${shopName} (${shopeeShopId})`);
    } else {
      // Create new shop
      shop = this.shopRepository.create({
        userId,
        shopeeShopId,
        shopName,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiresAt,
        isActive: true,
      });

      this.logger.log(`Created new shop: ${shopName} (${shopeeShopId})`);
    }

    return this.shopRepository.save(shop);
  }

  /**
   * Get decrypted access token
   */
  getDecryptedAccessToken(shop: Shop): string {
    return this.encryptionService.decrypt(shop.accessToken);
  }

  /**
   * Get decrypted refresh token
   */
  getDecryptedRefreshToken(shop: Shop): string {
    return this.encryptionService.decrypt(shop.refreshToken);
  }

  /**
   * Refresh shop access token if expired or about to expire
   */
  async refreshTokenIfNeeded(shop: Shop): Promise<Shop> {
    const now = new Date();
    const bufferTime = 5 * 60 * 1000; // 5 minutes buffer

    // Check if token is expired or about to expire
    if (shop.tokenExpiresAt && shop.tokenExpiresAt.getTime() - now.getTime() < bufferTime) {
      this.logger.log(`Refreshing token for shop: ${shop.shopName}`);

      try {
        const decryptedRefreshToken = this.getDecryptedRefreshToken(shop);

        const tokenResponse = await this.shopeeApiService.refreshAccessToken(
          decryptedRefreshToken,
          shop.shopeeShopId,
        );

        // Update shop with new tokens
        shop.accessToken = this.encryptionService.encrypt(
          tokenResponse.access_token,
        );
        shop.refreshToken = this.encryptionService.encrypt(
          tokenResponse.refresh_token,
        );
        shop.tokenExpiresAt = new Date(
          Date.now() + tokenResponse.expire_in * 1000,
        );

        return this.shopRepository.save(shop);
      } catch (error) {
        this.logger.error(
          `Failed to refresh token for shop ${shop.id}`,
          error.stack,
        );

        // Mark shop as inactive if refresh fails
        shop.isActive = false;
        await this.shopRepository.save(shop);

        throw new BadRequestException(
          'Failed to refresh shop token. Please reconnect your shop.',
        );
      }
    }

    return shop;
  }

  /**
   * Deactivate shop
   */
  async deactivateShop(id: string, userId: string): Promise<void> {
    const shop = await this.findById(id);

    // Check ownership
    if (shop.userId !== userId) {
      throw new BadRequestException('You do not own this shop');
    }

    shop.isActive = false;
    await this.shopRepository.save(shop);

    this.logger.log(`Deactivated shop: ${shop.shopName} (${shop.id})`);
  }

  /**
   * Delete shop
   */
  async deleteShop(id: string, userId: string): Promise<void> {
    const shop = await this.findById(id);

    // Check ownership
    if (shop.userId !== userId) {
      throw new BadRequestException('You do not own this shop');
    }

    await this.shopRepository.remove(shop);

    this.logger.log(`Deleted shop: ${shop.shopName} (${shop.id})`);
  }

  /**
   * Get active shops for sync jobs
   */
  async getActiveShops(): Promise<Shop[]> {
    return this.shopRepository.find({
      where: { isActive: true },
    });
  }

  /**
   * Update last synced timestamp
   */
  async updateLastSynced(shopId: string, lastSyncedOrderSn?: string): Promise<void> {
    await this.shopRepository.update(shopId, {
      lastSyncedAt: new Date(),
      ...(lastSyncedOrderSn && { lastSyncedOrderSn }),
    });
  }
}
