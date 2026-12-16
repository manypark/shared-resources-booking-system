import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { Reservation } from '../../domain/aggregates/reservation.js';
import { ReservationId } from '../../domain/value-objects/reservation-id.js';
import { ReservationPeriod } from '../../domain/value-objects/reservation-period.js';
import { ReservationRepository } from '../../domain/repositories/reservation.repository.js';
import { ReservationSnapshot, InvalidReservationSnapshotError } from '../../domain/value-objects/reservation-snapshot.js';

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function restoreSnapshot(value: unknown): ReservationSnapshot {

  if (!isJsonObject(value)) {
    throw new InvalidReservationSnapshotError(
      'Stored reservation snapshot must be a JSON object.',
    );
  }

  const {
    resourceName,
    categoryId,
    categoryLabel,
    svgKey,
    location,
  } = value;

  if (
    typeof resourceName !== 'string' ||
    typeof categoryId !== 'string' ||
    typeof categoryLabel !== 'string' ||
    typeof svgKey !== 'string' ||
    (location !== null && typeof location !== 'string')
  ) {
    throw new InvalidReservationSnapshotError(
      'Stored reservation snapshot has an invalid structure.',
    );
  }

  return ReservationSnapshot.create({
    resourceName,
    categoryId,
    categoryLabel,
    svgKey,
    location,
  });
}

@Injectable()
export class PrismaReservationRepository implements ReservationRepository {

  constructor(private readonly prisma: PrismaService) {}

  async findById(id: ReservationId): Promise<Reservation | null> {
    const record = await this.prisma.reservation.findUnique({
      where: {
        id: id.value,
      },
    });

    if (!record) {
      return null;
    }

    return Reservation.restore({
      id: ReservationId.create(record.id),
      userId: record.userId,
      resourceId: record.resourceId,
      period: ReservationPeriod.create(record.startAt, record.endAt),
      snapshot: restoreSnapshot(record.resourceSnapshot),
      status: record.status,
      createdAt: record.createdAt,
      cancelledAt: record.cancelledAt,
    });
  }

  async save(reservation: Reservation): Promise<void> {
    
    const snapshot = reservation.reservationSnapshot;

    const resourceSnapshot = {
      resourceName: snapshot.resourceName,
      categoryId: snapshot.categoryId,
      categoryLabel: snapshot.categoryLabel,
      svgKey: snapshot.svgKey,
      location: snapshot.location,
    };

    const period = reservation.reservationPeriod;

    await this.prisma.reservation.upsert({
      where: {
        id: reservation.reservationId.value,
      },
      create: {
        id: reservation.reservationId.value,
        userId: reservation.userId,
        resourceId: reservation.resourceId,
        startAt: period.startAt,
        endAt: period.endAt,
        resourceSnapshot,
        status: reservation.status,
        createdAt: reservation.createdAt,
        cancelledAt: reservation.cancelledAt,
      },
      update: {
        userId: reservation.userId,
        resourceId: reservation.resourceId,
        startAt: period.startAt,
        endAt: period.endAt,
        resourceSnapshot,
        status: reservation.status,
        cancelledAt: reservation.cancelledAt,
      },
    });
  }
}
