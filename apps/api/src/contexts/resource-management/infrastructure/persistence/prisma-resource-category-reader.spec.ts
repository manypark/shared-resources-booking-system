import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { PrismaResourceCategoryReader } from './prisma-resource-category-reader.js';

const categoryRecord = {
  id: 'category-1',
  label: 'Meeting Rooms',
  svgKey: 'meeting-room',
  allowsLocation: true,
};

type FindUniqueArgs = {
  where: {
    id: string;
  };
  select: {
    id: true;
    label: true;
    svgKey: true;
    allowsLocation: true;
  };
};

const createHarness = (result = categoryRecord as typeof categoryRecord | null) => {
  const findUnique = vi.fn(
    async (_args: FindUniqueArgs) => result,
  );

  const prisma = {
    resourceCategory: {
      findUnique,
    },
  } as unknown as PrismaService;

  const reader = new PrismaResourceCategoryReader(prisma);

  return {
    reader,
    findUnique,
  };
};

describe('PrismaResourceCategoryReader', () => {
  it('returns the mapped category when it exists', async () => {
    const { reader } = createHarness();

    const result = await reader.findById('category-1');

    expect(result).toEqual({
      categoryId: 'category-1',
      label: 'Meeting Rooms',
      svgKey: 'meeting-room',
      allowsLocation: true,
    });
  });

  it('returns null when the category does not exist', async () => {
    const { reader } = createHarness(null);

    const result = await reader.findById('unknown-category');

    expect(result).toBeNull();
  });

  it('queries Prisma using the provided category ID', async () => {
    const { reader, findUnique } = createHarness();

    await reader.findById('category-1');

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'category-1',
        },
      }),
    );
  });

  it('selects only the required category fields', async () => {
    const { reader, findUnique } = createHarness();

    await reader.findById('category-1');

    const query = findUnique.mock.calls[0]?.[0];

    expect(query?.select).toEqual({
      id: true,
      label: true,
      svgKey: true,
      allowsLocation: true,
    });
  });
});