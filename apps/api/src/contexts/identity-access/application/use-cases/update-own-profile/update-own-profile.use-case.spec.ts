
import { describe, expect, it, vi } from 'vitest';

import { UpdateOwnProfileUseCase } from './update-own-profile.use-case.js';

import {
  DepartmentNotFoundError,
  UserNotFoundError,
} from '../../errors/identity-access.errors.js';

import type { UserRepository } from '../../../domain/repositories/user.repository.js';
import { User } from '../../../domain/aggregates/user/user.js';

import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { Email } from '../../../domain/value-objects/user/email.js';
import { PasswordHash } from '../../../domain/value-objects/user/password-hash.js';
import { UserProfile } from '../../../domain/value-objects/user/user-profile.js';

import type { DepartmentReader } from '../../contracts/department-reader.js';

import type { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import type { Clock } from '../../../../../shared/application/contracts/clock.js';

const now = new Date('2026-12-11T10:00:00-06:00');

const user = User.register({
  id: UserId.create('user-1'),
  email: Email.create('user@example.com'),
  passwordHash: PasswordHash.create('stored-hash'),
  profile: UserProfile.create({
    firstNames: 'John',
    lastNames: 'Smith',
    address: 'Old Street 123',
    phone: '+525500000000',
    departmentId: 'department-1',
  }),
  createdAt: new Date('2026-12-10T08:00:00-06:00'),
});

const actor: AuthenticatedActor = {
  userId: 'user-1',
  sessionId: 'session-1',
  role: 'USER',
};

const validInput = {
  firstNames: 'Jose Manuel',
  lastNames: 'Maldonado Lopez',
  address: 'New Street 456',
  phone: '+525512345678',
  departmentId: 'department-2',
  actor,
};

const createHarness = (
  options: {
    selectedUser?: User | null;
    departmentExists?: boolean;
    actor?: AuthenticatedActor;
  } = {},
) => {
  const selectedUser =
    options.selectedUser === undefined ? user : options.selectedUser;

  const findById = vi.fn(async (_id: UserId): Promise<User | null> => {
    return selectedUser;
  });

  const save = vi.fn(async (_user: User): Promise<void> => {});

  const existsById = vi.fn(
    async (_departmentId: string): Promise<boolean> =>
      options.departmentExists ?? true,
  );

  const repository: UserRepository = {
    findById,
    findByEmail: vi.fn(),
    existsByEmail: vi.fn(),
    save,
  };

  const departmentReader: DepartmentReader = {
    existsById,
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const useCase = new UpdateOwnProfileUseCase(
    repository,
    departmentReader,
    clock,
  );

  return {
    useCase,
    findById,
    existsById,
    save,
    selectedUser,
  };
};

describe('UpdateOwnProfileUseCase', () => {
  it('updates and persists the authenticated user profile', async () => {
    const harness = createHarness();

    await harness.useCase.execute(validInput);

    expect(harness.findById).toHaveBeenCalledOnce();

    expect(harness.findById.mock.calls[0]?.[0].value).toBe('user-1');

    expect(harness.existsById).toHaveBeenCalledWith('department-2');

    expect(harness.selectedUser?.profile.firstNames).toBe('Jose Manuel');
    expect(harness.selectedUser?.profile.lastNames).toBe(
      'Maldonado Lopez',
    );
    expect(harness.selectedUser?.profile.address).toBe('New Street 456');
    expect(harness.selectedUser?.profile.phone).toBe('+525512345678');
    expect(harness.selectedUser?.profile.departmentId).toBe('department-2');

    expect(harness.selectedUser?.updatedAt).toEqual(now);
    expect(harness.save).toHaveBeenCalledWith(harness.selectedUser);
    expect(harness.save).toHaveBeenCalledOnce();
  });

  it('allows an administrator to update their own profile', async () => {
    const harness = createHarness();

    await harness.useCase.execute({
      ...validInput,
      actor: {
        ...actor,
        role: 'ADMIN',
      },
    });

    expect(harness.save).toHaveBeenCalledOnce();
  });

  it('rejects an unknown authenticated user', async () => {
    const harness = createHarness({
      selectedUser: null,
    });

    await expect(
      harness.useCase.execute(validInput),
    ).rejects.toBeInstanceOf(UserNotFoundError);

    expect(harness.existsById).not.toHaveBeenCalled();
    expect(harness.save).not.toHaveBeenCalled();
  });

  it('rejects an unknown department', async () => {
    const harness = createHarness({
      departmentExists: false,
    });

    await expect(
      harness.useCase.execute(validInput),
    ).rejects.toBeInstanceOf(DepartmentNotFoundError);

    expect(harness.save).not.toHaveBeenCalled();
  });

  it('rejects a profile with missing required information', async () => {
    const harness = createHarness();

    await expect(
      harness.useCase.execute({
        ...validInput,
        phone: ' ',
      }),
    ).rejects.toThrow();

    expect(harness.findById).not.toHaveBeenCalled();
    expect(harness.save).not.toHaveBeenCalled();
  });
});
