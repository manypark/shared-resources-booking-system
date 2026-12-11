import { describe, expect, it, vi } from 'vitest';
import {
  UpdateResourceUseCase,
} from './update-resource.use-case.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';

import { Resource } from '../../../domain/aggregates/resource.js';
import { ResourceRepository } from '../../../domain/repositories/resource.repository.js';
import { ResourceId } from '../../../domain/value-objects/resource-id.js';
import { ResourceName } from '../../../domain/value-objects/resource-name.js';
import { ResourceLocation } from '../../../domain/value-objects/resource-location.js';

import {
  ResourceCategory,
  ResourceCategoryReader,
} from '../../contracts/resource-category-reader.js';
import { 
    ResourceManagementForbiddenError, 
    ResourceNotFoundError, 
    ResourceCategoryNotFoundError, 
    ResourceLocationNotSupportedError
} from '../../errors/resource-managment.errors.js';

const now = new Date('2026-12-11T09:00:00-06:00');

const adminActor: AuthenticatedActor = {
  userId: 'admin-1',
  sessionId: 'session-1',
  role: 'ADMIN',
};

const userActor: AuthenticatedActor = {
  userId: 'user-1',
  sessionId: 'session-2',
  role: 'USER',
};

const roomCategory: ResourceCategory = {
  categoryId: 'rooms',
  label: 'Meeting Rooms',
  svgKey: 'meeting-room',
  allowsLocation: true,
};

const createResource = (): Resource =>
  Resource.create({
    id: ResourceId.create('resource-1'),
    name: ResourceName.create('Old Room'),
    categoryId: 'rooms',
    location: ResourceLocation.create('Floor 1'),
    createdAt: new Date('2026-12-10T08:00:00-06:00'),
  });

const createInput = () => ({
  resourceId: 'resource-1',
  name: 'New Room',
  categoryId: 'rooms',
  location: 'Floor 2',
  actor: adminActor,
});

const createHarness = (
  options: {
    resource?: Resource | null;
    category?: ResourceCategory | null;
  } = {},
) => {
  const selectedResource =
    options.resource === undefined ? createResource() : options.resource;

  const selectedCategory =
    options.category === undefined ? roomCategory : options.category;

  const findResource = vi.fn(
    async (_id: ResourceId): Promise<Resource | null> => selectedResource,
  );

  const findCategory = vi.fn(
    async (_categoryId: string): Promise<ResourceCategory | null> =>
      selectedCategory,
  );

  const save = vi.fn(async (_resource: Resource): Promise<void> => {});

  const resourceRepository: ResourceRepository = {
    findById: findResource,
    save,
  };

  const categoryReader: ResourceCategoryReader = {
    findById: findCategory,
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const useCase = new UpdateResourceUseCase(
    resourceRepository,
    categoryReader,
    clock,
  );

  return {
    useCase,
    findResource,
    findCategory,
    save,
    resource: selectedResource,
  };
};

describe('UpdateResourceUseCase', () => {
  it('updates and persists a resource successfully', async () => {
    const { useCase, resource, findResource, findCategory, save } =
      createHarness();

    await useCase.execute(createInput());

    expect(findResource).toHaveBeenCalledOnce();
    expect(findCategory).toHaveBeenCalledWith('rooms');
    expect(resource?.name.value).toBe('New Room');
    expect(resource?.categoryId).toBe('rooms');
    expect(resource?.location?.value).toBe('Floor 2');
    expect(resource?.updatedAt).toEqual(now);
    expect(save).toHaveBeenCalledOnce();
  });

  it('rejects a non-admin actor', async () => {
    const { useCase, findResource, findCategory, save } = createHarness();

    await expect(
      useCase.execute({
        ...createInput(),
        actor: userActor,
      }),
    ).rejects.toBeInstanceOf(ResourceManagementForbiddenError);

    expect(findResource).not.toHaveBeenCalled();
    expect(findCategory).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an unknown resource', async () => {
    const { useCase, findCategory, save } = createHarness({
      resource: null,
    });

    await expect(
      useCase.execute(createInput()),
    ).rejects.toBeInstanceOf(ResourceNotFoundError);

    expect(findCategory).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an unknown category', async () => {
    const { useCase, save } = createHarness({
      category: null,
    });

    await expect(
      useCase.execute(createInput()),
    ).rejects.toBeInstanceOf(ResourceCategoryNotFoundError);

    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a location unsupported by the category', async () => {
    const { useCase, save } = createHarness({
      category: {
        ...roomCategory,
        categoryId: 'vehicles',
        allowsLocation: false,
      },
    });

    await expect(
      useCase.execute({
        ...createInput(),
        categoryId: 'vehicles',
        location: 'Parking A',
      }),
    ).rejects.toBeInstanceOf(ResourceLocationNotSupportedError);

    expect(save).not.toHaveBeenCalled();
  });

  it('does not update a deleted resource', async () => {
    const resource = createResource();

    resource.softDelete(new Date('2026-12-10T09:00:00-06:00'));

    const { useCase, save } = createHarness({ resource });

    await expect(
      useCase.execute(createInput()),
    ).rejects.toMatchObject({
      code: 'RESOURCE_ALREADY_DELETED',
    });

    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an empty resource name', async () => {
    const { useCase, save } = createHarness();

    await expect(
      useCase.execute({
        ...createInput(),
        name: ' ',
      }),
    ).rejects.toThrow();

    expect(save).not.toHaveBeenCalled();
  });

  it('allows updating without a location', async () => {
    const { useCase, resource, save } = createHarness();

    await useCase.execute({
      ...createInput(),
      location: null,
    });

    expect(resource?.location).toBeNull();
    expect(save).toHaveBeenCalledOnce();
  });
});
