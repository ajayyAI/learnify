import { Module } from '@nestjs/common';
import { AssetsService } from './assets.service';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [AssetsService],
  exports: [AssetsService],
})
export class AssetsModule {}
