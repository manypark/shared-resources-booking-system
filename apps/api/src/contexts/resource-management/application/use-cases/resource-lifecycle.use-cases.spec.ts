import { describe, expect, it, vi } from 'vitest';
import { ActivateResourceUseCase } from './activate-resource/activate-resource.use-case.js';
import { DeactivateResourceUseCase } from './deactivate-resource/deactivate-resource.use-case.js';
import { DeleteResourceUseCase } from './delete-resource/delete-resource.use-case.js';
import { Clock } from '../../../../shared/application/contracts/clock.js';
import { AuthenticatedActor } from '../../../../shared/application/contracts/authenticated-actor.js';
import { Resource } from '../../domain/aggregates/resource.js';
import { ResourceRepository } from '../../domain/repositories/resource.repository.js';
import { ResourceId } from '../../domain/value-objects/resource-id.js';
import { ResourceName } from '../../domain/value-objects/resource-name.js';
import { RESOURCE_STATUS } from '../../domain/value-objects/resource-status.js';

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

const createResource = (
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED' = 'ACTIVE',
): Resource => {
  const resource = Resource.create({
    id: ResourceId.create('resource-1'),
    name: ResourceName.create('Room A'),
    categoryId: 'rooms',
    createdAt: new Date('2026-12-10T08:00:00-06:00'),
  });

  if (status === 'INACTIVE') {
    resource.deactivate(new Date('2026-12-10T09:00:00-06:00'));
  }

  if (status === 'DELETED') {
    resource.softDelete(new Date('2026-12-10T09:00:00-06:00'));
  }

  return resource;
};

const createHarness = (resource: Resource | null) => {
  const findById = vi.fn(
    async (_id: ResourceId): Promise<Resource | null> => resource,
  );

  const save = vi.fn(async (_resource: Resource): Promise<void> => {});

  const repository: ResourceRepository = {
    findById,
    save,
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  return {
    repository,
    clock,
    findById,
    save,
  };
};

describe('ActivateResourceUseCase', () => {
  it('activates and persists an inactive resource', async () => {
    const resource = createResource('INACTIVE');
    const { repository, clock, save } = createHarness(resource);

    const useCase = new ActivateResourceUseCase(repository, clock);

    await useCase.execute({
      resourceId: 'resource-1',
      actor: adminActor,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.ACTIVE);
    expect(resource.updatedAt).toEqual(now);
    expect(save).toHaveBeenCalledWith(resource);
  });

  it('rejects a non-admin actor', async () => {
    const { repository, clock, findById, save } = createHarness(
      createResource('INACTIVE'),
    );

    const useCase = new ActivateResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: userActor,
      }),
    ).rejects.toThrow(/Only administrators/);

    expect(findById).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects activation when the resource does not exist', async () => {
    const { repository, clock, save } = createHarness(null);

    const useCase = new ActivateResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: adminActor,
      }),
    ).rejects.toThrow(/Resource was not found/);

    expect(save).not.toHaveBeenCalled();
  });

  it('does not activate an already active resource', async () => {
    const resource = createResource();
    const { repository, clock, save } = createHarness(resource);

    const useCase = new ActivateResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: adminActor,
      }),
    ).rejects.toMatchObject({
      code: 'RESOURCE_ALREADY_ACTIVE',
    });

    expect(save).not.toHaveBeenCalled();
  });
});

describe('DeactivateResourceUseCase', () => {
  it('deactivates and persists an active resource', async () => {
    const resource = createResource();
    const { repository, clock, save } = createHarness(resource);

    const useCase = new DeactivateResourceUseCase(repository, clock);

    await useCase.execute({
      resourceId: 'resource-1',
      actor: adminActor,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.INACTIVE);
    expect(resource.updatedAt).toEqual(now);
    expect(save).toHaveBeenCalledWith(resource);
  });

  it('rejects a non-admin actor', async () => {
    const { repository, clock, findById, save } = createHarness(
      createResource(),
    );

    const useCase = new DeactivateResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: userActor,
      }),
    ).rejects.toThrow(/Only administrators/);

    expect(findById).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects deactivation when the resource does not exist', async () => {
    const { repository, clock, save } = createHarness(null);

    const useCase = new DeactivateResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: adminActor,
      }),
    ).rejects.toThrow(/Resource was not found/);

    expect(save).not.toHaveBeenCalled();
  });

  it('does not deactivate an already inactive resource', async () => {
    const resource = createResource('INACTIVE');
    const { repository, clock, save } = createHarness(resource);

    const useCase = new DeactivateResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: adminActor,
      }),
    ).rejects.toMatchObject({
      code: 'RESOURCE_ALREADY_INACTIVE',
    });

    expect(save).not.toHaveBeenCalled();
  });
});

describe('DeleteResourceUseCase', () => {
  it('soft deletes and persists an active resource', async () => {
    const resource = createResource();
    const { repository, clock, save } = createHarness(resource);

    const useCase = new DeleteResourceUseCase(repository, clock);

    await useCase.execute({
      resourceId: 'resource-1',
      actor: adminActor,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.DELETED);
    expect(resource.deletedAt).toEqual(now);
    expect(save).toHaveBeenCalledWith(resource);
  });

  it('allows soft deletion of an inactive resource', async () => {
    const resource = createResource('INACTIVE');
    const { repository, clock, save } = createHarness(resource);

    const useCase = new DeleteResourceUseCase(repository, clock);

    await useCase.execute({
      resourceId: 'resource-1',
      actor: adminActor,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.DELETED);
    expect(save).toHaveBeenCalledOnce();
  });

  it('rejects a non-admin actor', async () => {
    const { repository, clock, findById, save } = createHarness(
      createResource(),
    );

    const useCase = new DeleteResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: userActor,
      }),
    ).rejects.toThrow(/Only administrators/);

    expect(findById).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects deletion when the resource does not exist', async () => {
    const { repository, clock, save } = createHarness(null);

    const useCase = new DeleteResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: adminActor,
      }),
    ).rejects.toThrow(/Resource was not found/);

    expect(save).not.toHaveBeenCalled();
  });

  it('does not delete an already deleted resource', async () => {
    const resource = createResource('DELETED');
    const { repository, clock, save } = createHarness(resource);

    const useCase = new DeleteResourceUseCase(repository, clock);

    await expect(
      useCase.execute({
        resourceId: 'resource-1',
        actor: adminActor,
      }),
    ).rejects.toMatchObject({
      code: 'RESOURCE_ALREADY_DELETED',
    });

    expect(save).not.toHaveBeenCalled();
  });
});
