import { Module } from '@nestjs/common';
import { CutiController } from '../controllers/cuti.controller';
import { CutiService } from '../services/cuti.service';

@Module({
  controllers: [CutiController],
  providers: [CutiService],
  exports: [CutiService],
})
export class CutiModule {}
