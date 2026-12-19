import { Module } from '@nestjs/common';
import { PenilaianController } from '../controllers/penilaian.controller';
import { PenilaianService } from '../services/penilaian.service';

@Module({
  controllers: [PenilaianController],
  providers: [PenilaianService],
  exports: [PenilaianService],
})
export class PenilaianModule {}
