import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { Resource } from '../../domain/aggregates/resource.js';
import { ResourceId } from '../../domain/value-objects/resource-id.js';
import { ResourceName } from '../../domain/value-objects/resource-name.js';

import { PrismaResourceRepository } from './prisma-resource-repository.js';

interface ResourceRecord {
  id: string;
  name: string;
  categoryId: string;
  location: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const createdAt = new Date('2026-12-10T08:00:00-06:00');
const updatedAt = new Date('2026-12-10T09:00:00-06:00');

const createRecord = (
  overrides: Partial<ResourceRecord> = {},
): ResourceRecord => ({
  id: 'resource-1',
  name: 'Room A',
  categoryId: 'rooms',
  location: 'Floor 2',
  status: 'ACTIVE',
  createdAt,
  updatedAt,
  deletedAt: null,
  ...overrides,
});

const createResource = (): Resource =>
  Resource.create({
    id: ResourceId.create('resource-1'),
    name: ResourceName.create('Room A'),
    categoryId: 'rooms',
    createdAt,
  });

const createHarness = (record: ResourceRecord | null = createRecord()) => {
  const findUnique = vi.fn(
    async (_args: { where: { id: string } }) => record,
  );

  const upsert = vi.fn(async (_args: unknown): Promise<void> => {});

  const prisma = {
    resource: {
      findUnique,
      upsert,
    },
  } as unknown as PrismaService;

  const repository = new PrismaResourceRepository(prisma);

  return {
    repository,
    findUnique,
    upsert,
  };
};

describe('PrismaResourceRepository', () => {
  describe('findById', () => {
    it('returns the restored resource when it exists', async () => {
      const { repository } = createHarness();

      const result = await repository.findById(
        ResourceId.create('resource-1'),
      );

      expect(result).toBeInstanceOf(Resource);
      expect(result?.resourceId.value).toBe('resource-1');
      expect(result?.name.value).toBe('Room A');
      expect(result?.categoryId).toBe('rooms');
      expect(result?.location?.value).toBe('Floor 2');
      expect(result?.createdAt).toEqual(createdAt);
      expect(result?.updatedAt).toEqual(updatedAt);
    });

    it('returns null when the resource does not exist', async () => {
      const { repository } = createHarness(null);

      const result = await repository.findById(
        ResourceId.create('unknown-resource'),
      );

      expect(result).toBeNull();
    });

    it('queries Prisma using the provided resource ID', async () => {
      const { repository, findUnique } = createHarness();

      await repository.findById(ResourceId.create('resource-1'));

      expect(findUnique).toHaveBeenCalledWith({
        where: {
          id: 'resource-1',
        },
      });
    });

    it('restores the original deleted state', async () => {
      const deletionDate = new Date('2026-12-10T10:00:00-06:00');

      const { repository } = createHarness(
        createRecord({
          status: 'DELETED',
          updatedAt: deletionDate,
          deletedAt: deletionDate,
        }),
      );

      const result = await repository.findById(
        ResourceId.create('resource-1'),
      );

      expect(result?.status.value).toBe('DELETED');
      expect(result?.deletedAt).toEqual(deletionDate);
    });

    it('restores a resource without location', async () => {
      const { repository } = createHarness(
        createRecord({
          location: null,
        }),
      );

      const result = await repository.findById(
        ResourceId.create('resource-1'),
      );

      expect(result?.location).toBeNull();
    });
  });

  describe('save', () => {
    it('persists a new resource using upsert', async () => {
      const { repository, upsert } = createHarness();

      const resource = createResource();

      await repository.save(resource);

      expect(upsert).toHaveBeenCalledOnce();

      const args = upsert.mock.calls[0]?.[0] as {
        where: { id: string };
        create: Record<string, unknown>;
      };

      expect(args.where).toEqual({
        id: 'resource-1',
      });

      expect(args.create).toEqual({
        id: 'resource-1',
        name: 'Room A',
        categoryId: 'rooms',
        location: null,
        status: 'ACTIVE',
        createdAt,
        updatedAt: createdAt,
        deletedAt: null,
      });
    });

    it('persists the updated state of an existing resource', async () => {
      const { repository, upsert } = createHarness();

      const resource = createResource();

      resource.deactivate(updatedAt);

      await repository.save(resource);

      const args = upsert.mock.calls[0]?.[0] as {
        update: Record<string, unknown>;
      };

      expect(args.update).toEqual({
        name: 'Room A',
        categoryId: 'rooms',
        location: null,
        status: 'INACTIVE',
        updatedAt,
        deletedAt: null,
      });
    });

    it('persists the deletion timestamp when a resource is soft deleted', async () => {
      const { repository, upsert } = createHarness();

      const resource = createResource();

      resource.softDelete(updatedAt);

      await repository.save(resource);

      const args = upsert.mock.calls[0]?.[0] as {
        update: Record<string, unknown>;
      };

      expect(args.update).toMatchObject({
        status: 'DELETED',
        updatedAt,
        deletedAt: updatedAt,
      });
    });
  });
});