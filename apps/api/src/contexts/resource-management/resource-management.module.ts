import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../shared/infrastructure/database/database.module.js';
import { SharedInfrastructureModule } from '../../shared/infrastructure/shared-infrastructure.module.js';

import { PrismaResourceRepository } from './infrastructure/persistence/index.js';
import { PrismaResourceCategoryReader } from './infrastructure/readers/prisma-resource-category-reader.js';

import {
  RESOURCE_REPOSITORY,
  RESOURCE_CATEGORY_READER,
} from './application/contracts/resource-management.tokens.js';

@Module({
  imports: [
    DatabaseModule,
    SharedInfrastructureModule,
  ],
  providers: [
    PrismaResourceRepository,
    PrismaResourceCategoryReader,
    {
      provide: RESOURCE_REPOSITORY,
      useExisting: PrismaResourceRepository,
    },
    {
      provide: RESOURCE_CATEGORY_READER,
      useExisting: PrismaResourceCategoryReader,
    },
  ],
})
export class ResourceManagementModule {}
