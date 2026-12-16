import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import type { DepartmentReader } from '../../application/contracts/department-reader.js';

@Injectable()
export class PrismaDepartmentReader implements DepartmentReader {
  constructor(private readonly prisma: PrismaService) {}

  async existsById(departmentId: string): Promise<boolean> {
    const department = await this.prisma.department.findUnique({
      where: {
        id: departmentId,
      },
      select: {
        id: true,
      },
    });

    return department !== null;
  }
}
