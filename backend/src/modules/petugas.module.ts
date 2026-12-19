import { Module } from '@nestjs/common';
import { PetugasController } from '../controllers/petugas.controller';
import { PetugasService } from '../services/petugas.service';

@Module({
  controllers: [PetugasController],
  providers: [PetugasService],
  exports: [PetugasService],
})
export class PetugasModule {}
