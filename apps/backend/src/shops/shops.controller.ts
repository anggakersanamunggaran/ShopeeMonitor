import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Redirect,
  UseGuards,
  Request,
  Res,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Request as ExpressRequest, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { ShopsService } from './shops.service';
import { ShopeeApiService } from '../common/services/shopee-api.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MockOAuthService } from './mock-oauth.service';

interface AuthRequest extends ExpressRequest {
  user: {
    id: string;
    email: string;
  };
}

@Controller('shops')
export class ShopsController {
  private readonly logger = new Logger(ShopsController.name);

  constructor(
    private readonly shopsService: ShopsService,
    private readonly shopeeApiService: ShopeeApiService,
    private readonly mockOAuthService: MockOAuthService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Get all user shops
   * GET /api/shops
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  async getUserShops(@Request() req: AuthRequest) {
    const shops = await this.shopsService.findByUserId(req.user.id);

    // Don't return encrypted tokens to frontend
    return shops.map((shop) => ({
      id: shop.id,
      shopeeShopId: shop.shopeeShopId,
      shopName: shop.shopName,
      isActive: shop.isActive,
      lastSyncedAt: shop.lastSyncedAt,
      tokenExpiresAt: shop.tokenExpiresAt,
      createdAt: shop.createdAt,
    }));
  }

  /**
   * Get OAuth URL without redirecting (for popup flow)
   * GET /api/shops/oauth-url
   */
  @Get('oauth-url')
  @UseGuards(JwtAuthGuard)
  async getOAuthUrl(@Request() req: AuthRequest) {
    const isMockMode =
      this.configService.get<string>('ENABLE_MOCK_OAUTH') === 'true';

    if (isMockMode) {
      this.logger.log('Mock OAuth mode enabled');
      return { url: '/mock-oauth', isMockMode: true };
    }

    // Use user ID as state for OAuth callback validation
    const state = req.user.id;
    const authUrl = this.shopeeApiService.getAuthorizationUrl(state);

    this.logger.log(`Generating OAuth URL for user ${req.user.id}`);

    return { url: authUrl, isMockMode: false };
  }

  /**
   * Create mock shop for testing (when mock mode enabled)
   * POST /api/shops/mock-connect
   */
  @Post('mock-connect')
  @UseGuards(JwtAuthGuard)
  async mockConnect(@Request() req: AuthRequest) {
    const isMockMode =
      this.configService.get<string>('ENABLE_MOCK_OAUTH') === 'true';

    if (!isMockMode) {
      throw new BadRequestException('Mock OAuth is not enabled');
    }

    this.logger.log(`Creating mock shop for user ${req.user.id}`);

    const mockShop = this.mockOAuthService.generateMockShop();

    const shop = await this.shopsService.createOrUpdateFromOAuth(
      req.user.id,
      mockShop.shopeeShopId,
      mockShop.shopName,
      mockShop.accessToken,
      mockShop.refreshToken,
      mockShop.expiresIn,
    );

    return {
      success: true,
      shop: {
        id: shop.id,
        shopeeShopId: shop.shopeeShopId,
        shopName: shop.shopName,
        isActive: shop.isActive,
        lastSyncedAt: shop.lastSyncedAt,
        tokenExpiresAt: shop.tokenExpiresAt,
        createdAt: shop.createdAt,
      },
    };
  }

  /**
   * Initiate Shopee OAuth flow
   * GET /api/shops/connect
   */
  @Get('connect')
  @UseGuards(JwtAuthGuard)
  @Redirect()
  async connectShop(@Request() req: AuthRequest) {
    // Use user ID as state for OAuth callback validation
    const state = req.user.id;

    const authUrl = this.shopeeApiService.getAuthorizationUrl(state);

    this.logger.log(`User ${req.user.id} initiating Shopee OAuth`);

    return { url: authUrl };
  }

  /**
   * OAuth callback handler (uses postMessage for popup flow)
   * GET /api/shops/callback?code=xxx&shop_id=xxx&state=xxx
   */
  @Get('callback')
  async oauthCallback(
    @Query('code') code: string,
    @Query('shop_id') shopId: string,
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ||
      'http://localhost:5173';

    if (!code || !shopId || !state) {
      this.logger.error('OAuth callback missing parameters');
      const html = `
        <!DOCTYPE html>
        <html>
          <head><title>Connection Failed</title></head>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage(
                  {
                    type: 'oauth-error',
                    error: 'Missing required parameters'
                  },
                  '${frontendUrl}'
                );
                setTimeout(() => window.close(), 500);
              } else {
                window.location.href = '${frontendUrl}/settings?error=missing_params';
              }
            </script>
            <p>Connection failed. This window will close automatically...</p>
          </body>
        </html>
      `;
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    }

    try {
      // Exchange code for access token
      this.logger.log(`Exchanging OAuth code for shop ${shopId}`);
      const tokenResponse = await this.shopeeApiService.getAccessToken(
        code,
        shopId,
      );

      if (!tokenResponse.access_token) {
        throw new Error('Failed to get access token');
      }

      // Get shop info
      const shopInfo = await this.shopeeApiService.getShopInfo(
        tokenResponse.access_token,
        shopId,
      );

      // Create or update shop
      const shop = await this.shopsService.createOrUpdateFromOAuth(
        state, // state is user ID
        shopId,
        shopInfo.shop_name,
        tokenResponse.access_token,
        tokenResponse.refresh_token,
        tokenResponse.expire_in,
      );

      this.logger.log(`Successfully connected shop: ${shopInfo.shop_name}`);

      // Send success message via postMessage
      const html = `
        <!DOCTYPE html>
        <html>
          <head><title>Connected Successfully</title></head>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage(
                  {
                    type: 'oauth-success',
                    data: {
                      shopId: '${shop.shopeeShopId}',
                      shopName: '${shopInfo.shop_name}'
                    }
                  },
                  '${frontendUrl}'
                );
                setTimeout(() => window.close(), 500);
              } else {
                window.location.href = '${frontendUrl}/settings?success=shop_connected';
              }
            </script>
            <p>Shop connected successfully! This window will close automatically...</p>
          </body>
        </html>
      `;
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    } catch (error) {
      this.logger.error('OAuth callback error', error.stack);

      // Send error message via postMessage
      const errorMessage =
        error.message || 'Failed to connect shop. Please try again.';
      const html = `
        <!DOCTYPE html>
        <html>
          <head><title>Connection Failed</title></head>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage(
                  {
                    type: 'oauth-error',
                    error: '${errorMessage.replace(/'/g, "\\'")}'
                  },
                  '${frontendUrl}'
                );
                setTimeout(() => window.close(), 500);
              } else {
                window.location.href = '${frontendUrl}/settings?error=connection_failed';
              }
            </script>
            <p>Connection failed. This window will close automatically...</p>
          </body>
        </html>
      `;
      res.setHeader('Content-Type', 'text/html');
      return res.send(html);
    }
  }

  /**
   * Deactivate shop
   * POST /api/shops/:id/deactivate
   */
  @Post(':id/deactivate')
  @UseGuards(JwtAuthGuard)
  async deactivateShop(@Param('id') id: string, @Request() req: AuthRequest) {
    await this.shopsService.deactivateShop(id, req.user.id);
    return { message: 'Shop deactivated successfully' };
  }

  /**
   * Delete shop
   * DELETE /api/shops/:id
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteShop(@Param('id') id: string, @Request() req: AuthRequest) {
    await this.shopsService.deleteShop(id, req.user.id);
    return { message: 'Shop deleted successfully' };
  }

  /**
   * Manually trigger shop sync
   * POST /api/shops/:id/sync
   */
  @Post(':id/sync')
  @UseGuards(JwtAuthGuard)
  async syncShop(@Param('id') id: string, @Request() req: AuthRequest) {
    const shop = await this.shopsService.findById(id);

    // Check ownership
    if (shop.userId !== req.user.id) {
      throw new BadRequestException('You do not own this shop');
    }

    // Note: Sync will be triggered by WorkersService automatically via cron
    // Manual sync can be implemented by emitting an event or using a queue directly
    this.logger.log(`Manual sync requested for shop ${shop.shopName}`);

    return {
      message: 'Sync will be triggered on next scheduled run',
      shopId: shop.id,
    };
  }
}
