import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { PrismaResourceReservationReader } from './prisma-resource-reservation-reader.js';

const resourceRecord = {
  id: 'resource-1',
  name: 'Conference Room A',
  status: 'ACTIVE' as const,
  categoryId: 'category-1',
  location: 'Floor 2',
  category: {
    label: 'Meeting Rooms',
    svgKey: 'meeting-room',
  },
};

interface FindUniqueArgs {
  where: {
    id: string;
  };
  select: {
    id: true;
    name: true;
    status: true;
    categoryId: true;
    location: true;
    category: {
      select: {
        label: true;
        svgKey: true;
      };
    };
  };
}

const createHarness = (
  result: typeof resourceRecord | null = resourceRecord,
) => {
  const findUnique = vi.fn(
    async (_args: FindUniqueArgs) => result,
  );

  const prisma = {
    resource: {
      findUnique,
    },
  } as unknown as PrismaService;

  const reader = new PrismaResourceReservationReader(prisma);

  return {
    reader,
    findUnique,
  };
};

describe('PrismaResourceReservationReader', () => {
  it('returns the mapped resource when it exists', async () => {
    const { reader } = createHarness();

    const result = await reader.findById('resource-1');

    expect(result).toEqual({
      resourceId: 'resource-1',
      name: 'Conference Room A',
      status: 'ACTIVE',
      categoryId: 'category-1',
      categoryLabel: 'Meeting Rooms',
      svgKey: 'meeting-room',
      location: 'Floor 2',
    });
  });

  it('returns null when the resource does not exist', async () => {
    const { reader } = createHarness(null);

    const result = await reader.findById('unknown-resource');

    expect(result).toBeNull();
  });

  it('queries Prisma using the provided resource ID', async () => {
    const { reader, findUnique } = createHarness();

    await reader.findById('resource-1');

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'resource-1',
        },
      }),
    );
  });

  it('selects only the required resource and category fields', async () => {
    const { reader, findUnique } = createHarness();

    await reader.findById('resource-1');

    const query = findUnique.mock.calls[0]?.[0];

    expect(query?.select).toEqual({
      id: true,
      name: true,
      status: true,
      categoryId: true,
      location: true,
      category: {
        select: {
          label: true,
          svgKey: true,
        },
      },
    });
  });

  it('preserves null location when the resource has no location', async () => {
    const { reader } = createHarness({
      ...resourceRecord,
      location: '',
    });

    const result = await reader.findById('resource-1');

    expect(result?.location).toBe('');
  });
});