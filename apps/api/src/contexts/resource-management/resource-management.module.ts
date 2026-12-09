import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../shared/infrastructure/database/database.module.js';

@Module({
    imports: [DatabaseModule]
})
export class ResourceManagementModule {}