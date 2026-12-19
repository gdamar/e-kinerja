import { Module } from '@nestjs/common';
import { AkunController } from '../controllers/akun.controller';
import { AkunService } from '../services/akun.service';

@Module({
  controllers: [AkunController],
  providers: [AkunService],
  exports: [AkunService],
})
export class AkunModule {}
