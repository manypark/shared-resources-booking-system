
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { PrismaResourceCategoryReader } from './prisma-resource-category-reader.js';

describe('PrismaResourceCategoryReader', () => {
  let prisma: {
    resourceCategory: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  let reader: PrismaResourceCategoryReader;

  beforeEach(() => {
    vi.resetAllMocks();

    prisma = {
      resourceCategory: {
        findUnique: vi.fn(),
      },
    };

    reader = new PrismaResourceCategoryReader(
      prisma as unknown as PrismaService,
    );
  });

  it('should return the category when it exists', async () => {
    prisma.resourceCategory.findUnique.mockResolvedValue({
      id: 'category-123',
      label: 'Meeting Room',
      svgKey: 'meeting-room',
      allowsLocation: true,
    });

    const result = await reader.findById('category-123');

    expect(result).toEqual({
      categoryId: 'category-123',
      label: 'Meeting Room',
      svgKey: 'meeting-room',
      allowsLocation: true,
    });

    expect(prisma.resourceCategory.findUnique).toHaveBeenCalledWith({
      where: {
        id: 'category-123',
      },
      select: {
        id: true,
        label: true,
        svgKey: true,
        allowsLocation: true,
      },
    });
  });

  it('should return null when the category does not exist', async () => {
    prisma.resourceCategory.findUnique.mockResolvedValue(null);

    const result = await reader.findById('category-123');

    expect(result).toBeNull();
  });

  it('should propagate database errors', async () => {
    const error = new Error('Database error');

    prisma.resourceCategory.findUnique.mockRejectedValue(error);

    await expect(
      reader.findById('category-123'),
    ).rejects.toBe(error);
  });
});
