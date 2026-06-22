import { Injectable, Logger } from '@nestjs/common';

export interface MockShopData {
  shopeeShopId: string;
  shopName: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class MockOAuthService {
  private readonly logger = new Logger(MockOAuthService.name);
  private mockShopCounter = 0;

  /**
   * Generate mock shop data for testing without real Shopee credentials
   */
  generateMockShop(): MockShopData {
    this.mockShopCounter++;

    const mockShop = {
      shopeeShopId: `${1000000 + this.mockShopCounter}`,
      shopName: `Test Shop ${this.mockShopCounter}`,
      accessToken: this.generateMockToken('access'),
      refreshToken: this.generateMockToken('refresh'),
      expiresIn: 14400, // 4 hours in seconds
    };

    this.logger.log(
      `Generated mock shop: ${mockShop.shopName} (ID: ${mockShop.shopeeShopId})`,
    );

    return mockShop;
  }

  /**
   * Generate a fake token for testing
   */
  private generateMockToken(type: 'access' | 'refresh'): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `mock_${type}_${timestamp}_${random}`;
  }

  /**
   * Validate if a token is a mock token
   * Mock tokens always start with 'mock_' prefix
   */
  isValidMockToken(token: string): boolean {
    return Boolean(token && token.startsWith('mock_'));
  }

  /**
   * Mock token refresh - generates new tokens
   * Used when mock tokens are about to expire
   */
  mockRefreshToken(oldRefreshToken: string): MockShopData | null {
    if (!this.isValidMockToken(oldRefreshToken)) {
      this.logger.warn(
        `Attempted to refresh non-mock token: ${oldRefreshToken}`,
      );
      return null;
    }

    this.logger.log('Mock refreshing tokens');

    return {
      shopeeShopId: '1000001', // Keep existing shop ID for refresh
      shopName: 'Test Shop (Refreshed)',
      accessToken: this.generateMockToken('access'),
      refreshToken: this.generateMockToken('refresh'),
      expiresIn: 14400,
    };
  }

  /**
   * Generate mock response for API calls
   * Returns fake data based on the API endpoint
   */
  getMockApiResponse(endpoint: string): any {
    this.logger.debug(`Returning mock response for: ${endpoint}`);

    if (endpoint.includes('get_shop_info')) {
      return {
        shop_id: 1000001,
        shop_name: 'Test Shop',
        region: 'ID',
        status: 'NORMAL',
      };
    }

    if (endpoint.includes('get_product_list')) {
      return {
        response: {
          item_list: [],
          total_count: 0,
          has_next_page: false,
        },
      };
    }

    if (endpoint.includes('get_order_list')) {
      return {
        response: {
          order_list: [],
          more: false,
        },
      };
    }

    // Default empty response
    return {
      response: {},
    };
  }
}
