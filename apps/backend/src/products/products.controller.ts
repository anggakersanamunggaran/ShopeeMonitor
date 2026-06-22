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
import { ProductsService } from './products.service';
import { ProductQueryDto } from './dto/product-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthRequest extends ExpressRequest {
  user: {
    id: string;
    email: string;
  };
}

@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /**
   * Get all products with pagination
   * GET /api/products
   */
  @Get()
  async findAll(@Request() req: AuthRequest, @Query() query: ProductQueryDto) {
    return this.productsService.findAll(req.user.id, query);
  }

  /**
   * Get product by ID
   * GET /api/products/:id
   */
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: AuthRequest) {
    const product = await this.productsService.findOne(id, req.user.id);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  /**
   * Get low stock products
   * GET /api/products/low-stock
   */
  @Get('alerts/low-stock')
  async findLowStock(@Request() req: AuthRequest, @Query('threshold') threshold?: number) {
    return this.productsService.findLowStock(
      req.user.id,
      threshold ? parseInt(threshold.toString()) : 10,
    );
  }
}
