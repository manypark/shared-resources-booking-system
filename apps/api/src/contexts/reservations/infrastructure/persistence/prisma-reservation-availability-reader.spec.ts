import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { ReservationPeriod } from '../../domain/value-objects/reservation-period.js';

import { PrismaReservationAvailabilityReader } from './prisma-reservation-availability-reader.js';

interface FindFirstArgs {
  where: {
    resourceId: string;
    status: 'CONFIRMED';
    startAt: {
      lt: Date;
    };
    endAt: {
      gt: Date;
    };
  };
  select: {
    id: true;
  };
}

const startAt = new Date('2026-12-11T09:00:00-06:00');
const endAt = new Date('2026-12-11T10:00:00-06:00');

const createPeriod = () => ReservationPeriod.create(startAt, endAt);

const createHarness = (
  result: { id: string } | null = { id: 'reservation-1' },
) => {
  const findFirst = vi.fn(
    async (_args: FindFirstArgs): Promise<{ id: string } | null> => result,
  );

  const prisma = {
    reservation: {
      findFirst,
    },
  } as unknown as PrismaService;

  const reader = new PrismaReservationAvailabilityReader(prisma);

  return {
    reader,
    findFirst,
  };
};

describe('PrismaReservationAvailabilityReader', () => {
  it('returns true when an overlapping confirmed reservation exists', async () => {
    const { reader } = createHarness();

    const result = await reader.hasOverlap('resource-1', createPeriod());

    expect(result).toBe(true);
  });

  it('returns false when no overlapping confirmed reservation exists', async () => {
    const { reader } = createHarness(null);

    const result = await reader.hasOverlap('resource-1', createPeriod());

    expect(result).toBe(false);
  });

  it('queries only confirmed reservations for the requested resource', async () => {
    const { reader, findFirst } = createHarness();

    await reader.hasOverlap('resource-1', createPeriod());

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          resourceId: 'resource-1',
          status: 'CONFIRMED',
        }),
      }),
    );
  });

  it('uses exclusive interval boundaries to allow adjacent reservations', async () => {
    const { reader, findFirst } = createHarness();

    await reader.hasOverlap('resource-1', createPeriod());

    expect(findFirst).toHaveBeenCalledWith({
      where: {
        resourceId: 'resource-1',
        status: 'CONFIRMED',
        startAt: {
          lt: endAt,
        },
        endAt: {
          gt: startAt,
        },
      },
      select: {
        id: true,
      },
    });
  });
});