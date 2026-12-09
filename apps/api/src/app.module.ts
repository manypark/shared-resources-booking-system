import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { resolve } from 'node:path';

import { ReservationsModule } from './contexts/reservations/reservations.module.js';
import { IdentityAccessModule } from './contexts/identity-access/identity-access.module.js';
import { ResourceManagementModule } from './contexts/resource-management/resource-management.module.js';

@Module({
  imports     : [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolve(process.cwd(), '../../.env'),
    }),
    ReservationsModule,
    IdentityAccessModule,
    ResourceManagementModule,
  ],
  controllers : [],
  providers   : [],
})
export class AppModule {}