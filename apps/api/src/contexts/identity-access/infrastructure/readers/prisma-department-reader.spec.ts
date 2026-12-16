import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';
import { PrismaDepartmentReader } from './prisma-department-reader.js';

describe('PrismaDepartmentReader', () => {
  let prisma: {
    department: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  let reader: PrismaDepartmentReader;

  beforeEach(() => {
    vi.resetAllMocks();

    prisma = {
      department: {
        findUnique: vi.fn(),
      },
    };

    reader = new PrismaDepartmentReader(
      prisma as unknown as PrismaService,
    );
  });

  it('should return true when the department exists', async () => {
    prisma.department.findUnique.mockResolvedValue({
      id: 'department-123',
    });

    const result = await reader.existsById('department-123');

    expect(result).toBe(true);

    expect(prisma.department.findUnique).toHaveBeenCalledWith({
      where: {
        id: 'department-123',
      },
      select: {
        id: true,
      },
    });
  });

  it('should return false when the department does not exist', async () => {
    prisma.department.findUnique.mockResolvedValue(null);

    const result = await reader.existsById('department-123');

    expect(result).toBe(false);
  });

  it('should propagate database errors', async () => {
    const error = new Error('Database error');

    prisma.department.findUnique.mockRejectedValue(error);

    await expect(
      reader.existsById('department-123'),
    ).rejects.toBe(error);
  });
});
