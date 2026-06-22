import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SkuProfitSummary } from './entities/sku-profit-summary.entity';
import { ProfitService } from './profit.service';
import { ProfitController } from './profit.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SkuProfitSummary])],
  controllers: [ProfitController],
  providers: [ProfitService],
  exports: [ProfitService],
})
export class ProfitModule {}
