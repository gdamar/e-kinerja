import { Module } from '@nestjs/common';
import { LaporanController } from '../controllers/laporan.controller';
import { LaporanService } from '../services/laporan.service';

@Module({
  controllers: [LaporanController],
  providers: [LaporanService],
})
export class LaporanModule {}
