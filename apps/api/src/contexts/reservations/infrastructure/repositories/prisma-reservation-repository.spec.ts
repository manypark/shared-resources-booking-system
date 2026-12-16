import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { Reservation } from '../../domain/aggregates/reservation.js';
import { ReservationId } from '../../domain/value-objects/reservation-id.js';
import { PrismaReservationRepository } from './prisma-reservation-repository.js';
import { ReservationPeriod } from '../../domain/value-objects/reservation-period.js';
import { RESERVATION_STATUS } from '../../domain/value-objects/reservation-status.js';
import { InvalidReservationSnapshotError, ReservationSnapshot } from '../../domain/value-objects/reservation-snapshot.js';

const createdAt = new Date('2026-12-10T08:00:00-06:00');
const startAt = new Date('2026-12-11T10:00:00-06:00');
const endAt = new Date('2026-12-11T11:00:00-06:00');
const cancelledAt = new Date('2026-12-11T09:00:00-06:00');

const snapshotRecord = {
  resourceName: 'Conference Room A',
  categoryId: 'rooms',
  categoryLabel: 'Meeting Rooms',
  svgKey: 'meeting-room',
  location: 'Floor 2',
};

interface ReservationRecord {
  id: string;
  userId: string;
  resourceId: string;
  startAt: Date;
  endAt: Date;
  status: 'CONFIRMED' | 'CANCELLED';
  createdAt: Date;
  cancelledAt: Date | null;
  resourceSnapshot: unknown;
}

const createRecord = (
  overrides: Partial<ReservationRecord> = {},
): ReservationRecord => ({
  id: 'reservation-1',
  userId: 'user-1',
  resourceId: 'resource-1',
  startAt,
  endAt,
  status: 'CONFIRMED',
  createdAt,
  cancelledAt: null,
  resourceSnapshot: snapshotRecord,
  ...overrides,
});

const createReservation = (): Reservation =>
  Reservation.create({
    id: ReservationId.create('reservation-1'),
    userId: 'user-1',
    resourceId: 'resource-1',
    period: ReservationPeriod.create(startAt, endAt),
    snapshot: ReservationSnapshot.create(snapshotRecord),
    createdAt,
  });

const createHarness = (record: ReservationRecord | null = createRecord()) => {
  const findUnique = vi.fn(
    async (_args: { where: { id: string } }) => record,
  );

  const upsert = vi.fn(async (_args: unknown): Promise<void> => {});

  const prisma = {
    reservation: {
      findUnique,
      upsert,
    },
  } as unknown as PrismaService;

  const repository = new PrismaReservationRepository(prisma);

  return {
    repository,
    findUnique,
    upsert,
  };
};

describe('PrismaReservationRepository', () => {
  describe('findById', () => {
    it('returns the restored reservation when it exists', async () => {
      const { repository } = createHarness();

      const result = await repository.findById(
        ReservationId.create('reservation-1'),
      );

      expect(result).toBeInstanceOf(Reservation);
      expect(result?.reservationId.value).toBe('reservation-1');
      expect(result?.userId).toBe('user-1');
      expect(result?.resourceId).toBe('resource-1');
      expect(result?.status).toBe(RESERVATION_STATUS.CONFIRMED);
      expect(result?.reservationPeriod.startAt).toEqual(startAt);
      expect(result?.reservationPeriod.endAt).toEqual(endAt);
      expect(result?.reservationSnapshot.resourceName).toBe(
        'Conference Room A',
      );
      expect(result?.reservationSnapshot.categoryLabel).toBe('Meeting Rooms');
    });

    it('returns null when the reservation does not exist', async () => {
      const { repository } = createHarness(null);

      const result = await repository.findById(
        ReservationId.create('unknown-reservation'),
      );

      expect(result).toBeNull();
    });

    it('queries Prisma using the provided reservation ID', async () => {
      const { repository, findUnique } = createHarness();

      await repository.findById(ReservationId.create('reservation-1'));

      expect(findUnique).toHaveBeenCalledWith({
        where: {
          id: 'reservation-1',
        },
      });
    });

    it('restores the cancelled state and cancellation date', async () => {
      const { repository } = createHarness(
        createRecord({
          status: 'CANCELLED',
          cancelledAt,
        }),
      );

      const result = await repository.findById(
        ReservationId.create('reservation-1'),
      );

      expect(result?.status).toBe(RESERVATION_STATUS.CANCELLED);
      expect(result?.cancelledAt).toEqual(cancelledAt);
    });

    it('rejects an invalid stored resource snapshot', async () => {
      const { repository } = createHarness(
        createRecord({
          resourceSnapshot: {
            ...snapshotRecord,
            resourceName: 123,
          },
        }),
      );

      await expect(
        repository.findById(ReservationId.create('reservation-1')),
      ).rejects.toBeInstanceOf(InvalidReservationSnapshotError);
    });
  });

  describe('save', () => {
    it('persists a new reservation using upsert', async () => {
      const { repository, upsert } = createHarness();

      const reservation = createReservation();

      await repository.save(reservation);

      expect(upsert).toHaveBeenCalledOnce();

      const args = upsert.mock.calls[0]?.[0] as {
        where: Record<string, unknown>;
        create: Record<string, unknown>;
      };

      expect(args.where).toEqual({
        id: 'reservation-1',
      });

      expect(args.create).toEqual({
        id: 'reservation-1',
        userId: 'user-1',
        resourceId: 'resource-1',
        startAt,
        endAt,
        resourceSnapshot: snapshotRecord,
        status: 'CONFIRMED',
        createdAt,
        cancelledAt: null,
      });
    });

    it('persists the cancellation of an existing reservation', async () => {
      const { repository, upsert } = createHarness();

      const reservation = createReservation();

      reservation.cancel('user-1', cancelledAt);

      await repository.save(reservation);

      const args = upsert.mock.calls[0]?.[0] as {
        update: Record<string, unknown>;
      };

      expect(args.update).toEqual({
        userId: 'user-1',
        resourceId: 'resource-1',
        startAt,
        endAt,
        resourceSnapshot: snapshotRecord,
        status: 'CANCELLED',
        cancelledAt,
      });
    });
  });
});
