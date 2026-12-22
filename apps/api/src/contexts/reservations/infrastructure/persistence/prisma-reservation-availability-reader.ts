import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import type { ReservationPeriod } from '../../domain/value-objects/reservation-period.js';
import type { ReservationAvailabilityReader } from '../../application/contracts/reservation-availability-reader.js';

@Injectable()
export class PrismaReservationAvailabilityReader implements ReservationAvailabilityReader {

  constructor(private readonly prisma: PrismaService) {}

  async hasOverlap( resourceId: string, period: ReservationPeriod ): Promise<boolean> {

    const overlappingReservation = await this.prisma.reservation.findFirst({
      where: {
        resourceId,
        status  : 'CONFIRMED',
        startAt : {
          lt: period.endAt,
        },
        endAt   : {
          gt: period.startAt,
        },
      },
      select    : {
        id: true,
      },
    });

    return overlappingReservation !== null;
  }
}
