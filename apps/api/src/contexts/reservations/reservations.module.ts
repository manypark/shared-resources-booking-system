import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../shared/infrastructure/database/database.module.js';
import { PrismaReservationRepository } from './infrastructure/repositories/prisma-reservation-repository.js';
import { PrismaReservationAvailabilityReader } from './infrastructure/persistence/prisma-reservation-availability-reader.js';

@Module({
  imports   : [DatabaseModule],
  providers : [
    PrismaReservationAvailabilityReader,
    PrismaReservationRepository,
  ],
  exports   : [
    PrismaReservationAvailabilityReader,
    PrismaReservationRepository
  ],
})
export class ReservationsModule {}
