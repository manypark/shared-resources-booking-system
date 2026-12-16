import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { Resource } from '../../domain/aggregates/resource.js';
import { ResourceRepository } from '../../domain/repositories/resource.repository.js';
import { ResourceId, ResourceName, ResourceStatus, ResourceLocation } from '../../domain/value-objects/index.js';

@Injectable()
export class PrismaResourceRepository implements ResourceRepository {

  constructor(private readonly prisma: PrismaService) {}

  async findById(id: ResourceId): Promise<Resource | null> {

    const record = await this.prisma.resource.findUnique({
      where: {
        id: id.value,
      },
    });

    if (!record) {
      return null;
    }

    return Resource.restore({
      id        : ResourceId.create(record.id),
      name      : ResourceName.create(record.name),
      categoryId: record.categoryId,
      location  : record.location === null ? null : ResourceLocation.create(record.location),
      status    : ResourceStatus.create(record.status),
      createdAt : record.createdAt,
      updatedAt : record.updatedAt,
      deletedAt : record.deletedAt,
    });
  }

  async save(resource: Resource): Promise<void> {
    
    await this.prisma.resource.upsert({
      where: {
        id: resource.resourceId.value,
      },
      create: {
        id: resource.resourceId.value,
        name: resource.name.value,
        categoryId: resource.categoryId,
        location: resource.location?.value ?? null,
        status: resource.status.value,
        createdAt: resource.createdAt,
        updatedAt: resource.updatedAt,
        deletedAt: resource.deletedAt,
      },
      update: {
        name: resource.name.value,
        categoryId: resource.categoryId,
        location: resource.location?.value ?? null,
        status: resource.status.value,
        updatedAt: resource.updatedAt,
        deletedAt: resource.deletedAt,
      },
    });
  }
}