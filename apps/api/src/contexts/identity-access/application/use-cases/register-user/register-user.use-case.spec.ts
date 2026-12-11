import { describe, expect, it, vi } from 'vitest';
import { RegisterUserUseCase } from './register-user.use-case.js';
import {
  DepartmentNotFoundError,
  EmailAlreadyRegisteredError,
  InvalidRegistrationPasswordError,
} from '../../errors/identity-access.errors.js';
import { UserRepository } from '../../../domain/repositories/user.repository.js';
import { User } from '../../../domain/aggregates/user/user.js';
import { DepartmentReader } from '../../contracts/department-reader.js';
import { PasswordHasher } from '../../contracts/password-hasher.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';
import { USER_ROLE } from '../../../domain/value-objects/user/user-role.js';

const now = new Date('2026-12-11T09:00:00-06:00');

const validInput = {
  email: 'JOSE@example.com',
  password: 'secure-password',
  firstNames: 'Jose Manuel',
  lastNames: 'Maldonado Lopez',
  address: 'Main Street 123',
  phone: '+525512345678',
  departmentId: 'department-1',
};

const createHarness = (
  options: {
    emailExists?: boolean;
    departmentExists?: boolean;
  } = {},
) => {
  const existsByEmail = vi.fn(async () => options.emailExists ?? false);

  const findByEmail = vi.fn(async () => null);

  const save = vi.fn(async (_user: User): Promise<void> => {});

  const existsById = vi.fn(
    async (_departmentId: string) => options.departmentExists ?? true,
  );

  const hash = vi.fn(async (plainText: string) => `hashed-${plainText}`);

  const nowMock = vi.fn(() => new Date(now));

  const generate = vi.fn(() => 'user-generated-1');

  const userRepository: UserRepository = {
    findByEmail,
    existsByEmail,
    save,
  };

  const departmentReader: DepartmentReader = {
    existsById,
  };

  const passwordHasher: PasswordHasher = {
    hash,
  };

  const clock: Clock = {
    now: nowMock,
  };

  const idGenerator: IdGenerator = {
    generate,
  };

  const useCase = new RegisterUserUseCase(
    userRepository,
    departmentReader,
    passwordHasher,
    clock,
    idGenerator,
  );

  return {
    useCase,
    existsByEmail,
    existsById,
    hash,
    save,
    generate,
  };
};

describe('RegisterUserUseCase', () => {
  it('registers a user successfully with USER role', async () => {
    const {
      useCase,
      existsByEmail,
      existsById,
      hash,
      save,
      generate,
    } = createHarness();

    const result = await useCase.execute(validInput);

    expect(result.userId).toBe('user-generated-1');
    expect(existsByEmail).toHaveBeenCalledOnce();
    expect(existsById).toHaveBeenCalledWith('department-1');
    expect(hash).toHaveBeenCalledWith('secure-password');
    expect(generate).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledOnce();

    const savedUser = save.mock.calls[0]?.[0];

    expect(savedUser?.email.value).toBe('jose@example.com');
    expect(savedUser?.passwordHash.value).toBe(
      'hashed-secure-password',
    );
    expect(savedUser?.role.value).toBe(USER_ROLE.USER);
    expect(savedUser?.profile.firstNames).toBe('Jose Manuel');
    expect(savedUser?.profile.departmentId).toBe('department-1');
    expect(savedUser?.createdAt).toEqual(now);
  });

  it('rejects an email that is already registered', async () => {
    const { useCase, existsById, hash, save, generate } = createHarness({
      emailExists: true,
    });

    await expect(
      useCase.execute(validInput),
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);

    expect(existsById).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an unknown department', async () => {
    const { useCase, hash, generate, save } = createHarness({
      departmentExists: false,
    });

    await expect(
      useCase.execute(validInput),
    ).rejects.toBeInstanceOf(DepartmentNotFoundError);

    expect(hash).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an empty password', async () => {
    const { useCase, existsByEmail, hash, save } = createHarness();

    await expect(
      useCase.execute({
        ...validInput,
        password: '',
      }),
    ).rejects.toBeInstanceOf(InvalidRegistrationPasswordError);

    expect(existsByEmail).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an invalid email', async () => {
    const { useCase, existsByEmail, hash, save } = createHarness();

    await expect(
      useCase.execute({
        ...validInput,
        email: 'invalid-email',
      }),
    ).rejects.toThrow();

    expect(existsByEmail).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a profile with missing required information', async () => {
    const { useCase, hash, generate, save } = createHarness();

    await expect(
      useCase.execute({
        ...validInput,
        phone: ' ',
      }),
    ).rejects.toThrow();

    expect(hash).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
