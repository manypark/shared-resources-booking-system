import { describe, expect, it, vi } from 'vitest';

import type { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import type { Clock } from '../../../../../shared/application/contracts/clock.js';
import type { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';

import type { ResourceRepository } from '../../../domain/repositories/resource.repository.js';
import type { Resource } from '../../../domain/aggregates/resource.js';

import type {
  ResourceCategory,
  ResourceCategoryReader,
} from '../../contracts/resource-category-reader.js';
import { ResourceManagementForbiddenError, ResourceCategoryNotFoundError, ResourceLocationNotSupportedError } from '../../errors/resource-managment.errors.js';
import { CreateResourceUseCase } from './create-resource.use-case.js';

const now = new Date('2026-12-11T08:00:00-06:00');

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

const createInput = () => ({
  name: 'Conference Room A',
  categoryId: 'rooms',
  location: 'Floor 2',
  actor: adminActor,
});

const createHarness = (
  options: {
    actor?: AuthenticatedActor;
    category?: ResourceCategory | null;
  } = {},
) => {
  const selectedActor = options.actor ?? adminActor;
  const selectedCategory =
    options.category === undefined ? roomCategory : options.category;

  const findById = vi.fn(
    async (_categoryId: string): Promise<ResourceCategory | null> =>
      selectedCategory,
  );

  const save = vi.fn(async (_resource: Resource): Promise<void> => {});

  const generate = vi.fn(() => 'resource-generated-1');

  const categoryReader: ResourceCategoryReader = {
    findById,
  };

  const resourceRepository: ResourceRepository = {
    findById: vi.fn(),
    save,
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const idGenerator: IdGenerator = {
    generate,
  };

  const useCase = new CreateResourceUseCase(
    resourceRepository,
    categoryReader,
    clock,
    idGenerator,
  );

  return {
    useCase,
    findById,
    save,
    generate,
    selectedActor,
  };
};

describe('CreateResourceUseCase', () => {
  it('creates and persists a resource successfully', async () => {
    const { useCase, findById, save, generate } = createHarness();

    const result = await useCase.execute(createInput());

    expect(result.resourceId).toBe('resource-generated-1');
    expect(findById).toHaveBeenCalledWith('rooms');
    expect(generate).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledOnce();

    const savedResource = save.mock.calls[0]?.[0];

    expect(savedResource?.name.value).toBe('Conference Room A');
    expect(savedResource?.categoryId).toBe('rooms');
    expect(savedResource?.location?.value).toBe('Floor 2');
    expect(savedResource?.status.isActive()).toBe(true);
    expect(savedResource?.createdAt).toEqual(now);
  });

  it('rejects a non-admin actor', async () => {
    const { useCase, findById, save, generate } = createHarness({
      actor: userActor,
    });

    await expect(
      useCase.execute({
        ...createInput(),
        actor: userActor,
      }),
    ).rejects.toBeInstanceOf(ResourceManagementForbiddenError);

    expect(findById).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a category that does not exist', async () => {
    const { useCase, save } = createHarness({
      category: null,
    });

    await expect(
      useCase.execute(createInput()),
    ).rejects.toBeInstanceOf(ResourceCategoryNotFoundError);

    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a location for a category that does not support it', async () => {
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

  it('allows a resource without a location', async () => {
    const { useCase, save } = createHarness();

    await useCase.execute({
      ...createInput(),
      location: null,
    });

    const savedResource = save.mock.calls[0]?.[0];

    expect(savedResource?.location).toBeNull();
    expect(save).toHaveBeenCalledOnce();
  });

  it('rejects an invalid resource name', async () => {
    const { useCase, save } = createHarness();

    await expect(
      useCase.execute({
        ...createInput(),
        name: ' ',
      }),
    ).rejects.toThrow();

    expect(save).not.toHaveBeenCalled();
  });
});
