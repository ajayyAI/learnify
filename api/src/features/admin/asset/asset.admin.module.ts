import { AssetModule } from '@/features/assets/asset.module';
import { Module } from '@nestjs/common';
import { AssetAdminController } from './asset-admin.controller';

@Module({
  imports: [AssetModule],
  controllers: [AssetAdminController],
})
export class AssetAdminModule {}
