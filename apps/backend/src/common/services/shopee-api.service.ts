import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import * as crypto from 'crypto';
import Bottleneck from 'bottleneck';

@Injectable()
export class ShopeeApiService {
  private readonly logger = new Logger(ShopeeApiService.name);
  private readonly axiosInstance: AxiosInstance;
  private readonly partnerId: number;
  private readonly partnerKey: string;
  private readonly baseUrl: string;
  private readonly limiter: Bottleneck;

  constructor(private readonly configService: ConfigService) {
    this.partnerId = parseInt(
      this.configService.get<string>('SHOPEE_PARTNER_ID') || '0',
    );
    this.partnerKey = this.configService.get<string>('SHOPEE_PARTNER_KEY') || '';
    this.baseUrl = this.configService.get<string>('SHOPEE_API_BASE_URL') || 'https://partner.shopeemobile.com';

    // Create axios instance
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
    });

    // Rate limiter: Shopee allows 1000 requests per minute per partner
    // Being conservative with 500 requests per minute
    this.limiter = new Bottleneck({
      reservoir: 500,
      reservoirRefreshAmount: 500,
      reservoirRefreshInterval: 60 * 1000, // 1 minute
      maxConcurrent: 10,
      minTime: 120, // 120ms between requests
    });
  }

  /**
   * Generate Shopee API signature
   * Formula: HMAC-SHA256(partner_key, partner_id + path + timestamp)
   */
  private generateSignature(path: string, timestamp: number): string {
    const baseString = `${this.partnerId}${path}${timestamp}`;
    return crypto
      .createHmac('sha256', this.partnerKey)
      .update(baseString)
      .digest('hex');
  }

  /**
   * Generate shop-level authorization signature
   * Formula: HMAC-SHA256(partner_key, partner_id + path + timestamp + access_token + shop_id)
   */
  private generateShopSignature(
    path: string,
    timestamp: number,
    accessToken: string,
    shopId: string,
  ): string {
    const baseString = `${this.partnerId}${path}${timestamp}${accessToken}${shopId}`;
    return crypto
      .createHmac('sha256', this.partnerKey)
      .update(baseString)
      .digest('hex');
  }

  /**
   * Make partner-level API call (e.g., token refresh)
   */
  async callPartnerApi<T = any>(
    path: string,
    params: Record<string, any> = {},
  ): Promise<T> {
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.generateSignature(path, timestamp);

    const requestConfig: AxiosRequestConfig = {
      method: 'GET',
      url: path,
      params: {
        partner_id: this.partnerId,
        timestamp,
        sign,
        ...params,
      },
    };

    return this.limiter.schedule(async () => {
      try {
        this.logger.debug(`Calling Shopee API: ${path}`);
        const response = await this.axiosInstance.request<T>(requestConfig);
        return response.data;
      } catch (error) {
        this.logger.error(`Shopee API error: ${error.message}`, error.stack);
        throw error;
      }
    });
  }

  /**
   * Make shop-level API call (requires access token and shop ID)
   */
  async callShopApi<T = any>(
    path: string,
    accessToken: string,
    shopId: string,
    params: Record<string, any> = {},
    method: 'GET' | 'POST' = 'GET',
    body?: any,
  ): Promise<T> {
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.generateShopSignature(path, timestamp, accessToken, shopId);

    const requestConfig: AxiosRequestConfig = {
      method,
      url: path,
      params: {
        partner_id: this.partnerId,
        timestamp,
        access_token: accessToken,
        shop_id: shopId,
        sign,
        ...params,
      },
      data: body,
    };

    return this.limiter.schedule(async () => {
      try {
        this.logger.debug(`Calling Shopee Shop API: ${path} (Shop: ${shopId})`);
        const response = await this.axiosInstance.request<T>(requestConfig);
        return response.data;
      } catch (error) {
        this.logger.error(
          `Shopee Shop API error: ${error.message}`,
          error.stack,
        );
        throw error;
      }
    });
  }

  /**
   * Get OAuth authorization URL
   */
  getAuthorizationUrl(state: string): string {
    const redirectUri = this.configService.get<string>('SHOPEE_REDIRECT_URI') || '';
    const timestamp = Math.floor(Date.now() / 1000);
    const path = '/api/v2/shop/auth_partner';
    const sign = this.generateSignature(path, timestamp);

    return `${this.baseUrl}${path}?partner_id=${this.partnerId}&redirect=${encodeURIComponent(redirectUri)}&sign=${sign}&timestamp=${timestamp}&state=${state}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async getAccessToken(
    code: string,
    shopId: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    expire_in: number;
  }> {
    const path = '/api/v2/auth/token/get';
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.generateSignature(path, timestamp);

    try {
      const response = await this.axiosInstance.post(path, {
        code,
        shop_id: parseInt(shopId),
        partner_id: this.partnerId,
        timestamp,
        sign,
      });

      return response.data;
    } catch (error) {
      this.logger.error('Failed to get access token', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(
    refreshToken: string,
    shopId: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    expire_in: number;
  }> {
    const path = '/api/v2/auth/access_token/get';
    const timestamp = Math.floor(Date.now() / 1000);
    const sign = this.generateSignature(path, timestamp);

    try {
      const response = await this.axiosInstance.post(path, {
        refresh_token: refreshToken,
        shop_id: parseInt(shopId),
        partner_id: this.partnerId,
        timestamp,
        sign,
      });

      return response.data;
    } catch (error) {
      this.logger.error('Failed to refresh access token', error);
      throw error;
    }
  }

  /**
   * Get shop info
   */
  async getShopInfo(
    accessToken: string,
    shopId: string,
  ): Promise<{ shop_name: string; region: string }> {
    const path = '/api/v2/shop/get_shop_info';
    const response = await this.callShopApi(path, accessToken, shopId);

    if (response.error) {
      throw new Error(`Shopee API error: ${response.message}`);
    }

    return response;
  }
}
