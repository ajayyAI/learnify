import { UserModule } from '@/features/user/user.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { UserAdminController } from './user.admin.controller';
import { UserAdminService } from './user.admin.service';

@Module({
  imports: [PrismaModule, UserModule],
  controllers: [UserAdminController],
  providers: [UserAdminService],
  exports: [UserAdminService],
})
export class UserAdminModule {}
