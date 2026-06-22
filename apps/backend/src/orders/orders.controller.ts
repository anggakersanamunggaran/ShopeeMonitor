import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
  Request,
  NotFoundException,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { OrdersService } from './orders.service';
import { OrderQueryDto } from './dto/order-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthRequest extends ExpressRequest {
  user: {
    id: string;
    email: string;
  };
}

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * Get all orders with pagination
   * GET /api/orders
   */
  @Get()
  async findAll(@Request() req: AuthRequest, @Query() query: OrderQueryDto) {
    return this.ordersService.findAll(req.user.id, query);
  }

  /**
   * Get order by ID
   * GET /api/orders/:id
   */
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: AuthRequest) {
    const order = await this.ordersService.findOne(id, req.user.id);

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  /**
   * Get orders requiring attention
   * GET /api/orders/alerts/requiring-attention
   */
  @Get('alerts/requiring-attention')
  async findRequiringAttention(@Request() req: AuthRequest) {
    return this.ordersService.findRequiringAttention(req.user.id);
  }

  /**
   * Get order statistics
   * GET /api/orders/stats
   */
  @Get('statistics/summary')
  async getStatistics(@Request() req: AuthRequest, @Query('shopId') shopId?: string) {
    return this.ordersService.getStatistics(req.user.id, shopId);
  }
}
