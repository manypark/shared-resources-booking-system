import { Injectable } from '@nestjs/common';

import { ResourceCategory, ResourceCategoryReader } from '../../application/contracts/resource-category-reader.js';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

@Injectable()
export class PrismaResourceCategoryReader implements ResourceCategoryReader {

  constructor(private readonly prisma: PrismaService) {}

  async findById(categoryId: string): Promise<ResourceCategory | null> {

    const category = await this.prisma.resourceCategory.findUnique({
      where: {
        id: categoryId,
      },
      select: {
        id: true,
        label: true,
        svgKey: true,
        allowsLocation: true,
      },
    });

    if (!category) {
      return null;
    }

    return {
      categoryId    : category.id,
      label         : category.label,
      svgKey        : category.svgKey,
      allowsLocation: category.allowsLocation,
    };
  }
}
