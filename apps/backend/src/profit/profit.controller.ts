import {
  Controller,
  Get,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { ProfitService } from './profit.service';
import { ProfitQueryDto } from './dto/profit-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthRequest extends ExpressRequest {
  user: {
    id: string;
    email: string;
  };
}

@Controller('profit')
@UseGuards(JwtAuthGuard)
export class ProfitController {
  constructor(private readonly profitService: ProfitService) {}

  /**
   * Get overall profit summary
   * GET /api/profit/summary
   */
  @Get('summary')
  async getSummary(
    @Request() req: AuthRequest,
    @Query('shopId') shopId?: string,
    @Query('days') days?: number,
  ) {
    return this.profitService.getSummary(
      req.user.id,
      shopId,
      days ? parseInt(days.toString()) : 30,
    );
  }

  /**
   * Get profit by SKU
   * GET /api/profit/by-sku
   */
  @Get('by-sku')
  async findBySku(@Request() req: AuthRequest, @Query() query: ProfitQueryDto) {
    return this.profitService.findBySku(req.user.id, query);
  }

  /**
   * Get top performing SKUs
   * GET /api/profit/top-performers
   */
  @Get('top-performers')
  async getTopPerformers(
    @Request() req: AuthRequest,
    @Query('limit') limit?: number,
    @Query('shopId') shopId?: string,
  ) {
    return this.profitService.getTopPerformers(
      req.user.id,
      limit ? parseInt(limit.toString()) : 10,
      shopId,
    );
  }

  /**
   * Get worst performing SKUs
   * GET /api/profit/worst-performers
   */
  @Get('worst-performers')
  async getWorstPerformers(
    @Request() req: AuthRequest,
    @Query('limit') limit?: number,
    @Query('shopId') shopId?: string,
  ) {
    return this.profitService.getWorstPerformers(
      req.user.id,
      limit ? parseInt(limit.toString()) : 10,
      shopId,
    );
  }
}
