import { Module, Global } from '@nestjs/common';
import { EncryptionService } from './services/encryption.service';
import { ShopeeApiService } from './services/shopee-api.service';

@Global()
@Module({
  providers: [EncryptionService, ShopeeApiService],
  exports: [EncryptionService, ShopeeApiService],
})
export class CommonModule {}
