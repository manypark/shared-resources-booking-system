import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../shared/infrastructure/database/database.module.js';
import { PrismaResourceRepository, PrismaResourceCategoryReader } from './infrastructure/persistence/index.js';

@Module({
  imports   : [DatabaseModule],
  providers : [
    PrismaResourceCategoryReader,
    PrismaResourceRepository,
  ],
  exports   : [
    PrismaResourceCategoryReader,
    PrismaResourceRepository,
  ],
})
export class ResourceManagementModule {}
