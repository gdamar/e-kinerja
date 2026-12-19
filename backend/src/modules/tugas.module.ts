import { Module } from '@nestjs/common';
import { TugasController } from '../controllers/tugas.controller';
import { TugasService } from '../services/tugas.service';

@Module({
  controllers: [TugasController],
  providers: [TugasService],
  exports: [TugasService],
})
export class TugasModule {}
