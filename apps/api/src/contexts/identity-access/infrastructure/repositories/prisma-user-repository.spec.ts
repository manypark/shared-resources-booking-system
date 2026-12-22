
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { User } from '../../domain/aggregates/user/user.js';
import { Email } from '../../domain/value-objects/user/email.js';
import { PasswordHash } from '../../domain/value-objects/user/password-hash.js';
import { UserId } from '../../domain/value-objects/user/user-id.js';
import { UserProfile } from '../../domain/value-objects/user/user-profile.js';
import { UserRole } from '../../domain/value-objects/user/user-role.js';

import { PrismaUserRepository } from './prisma-user-repository.js';

const createdAt = new Date('2026-12-10T08:00:00-06:00');
const updatedAt = new Date('2026-12-10T09:00:00-06:00');

interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  firstNames: string;
  lastNames: string;
  address: string;
  phone: string;
  departmentId: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
}

const createRecord = (
  overrides: Partial<UserRecord> = {},
): UserRecord => ({
  id: 'user-1',
  email: 'jose@example.com',
  passwordHash: 'hashed-password',
  firstNames: 'Jose Manuel',
  lastNames: 'Maldonado Lopez',
  address: 'Main Street 123',
  phone: '+525512345678',
  departmentId: 'department-1',
  role: 'USER',
  createdAt,
  updatedAt,
  ...overrides,
});

const createUser = (): User =>
  User.register({
    id: UserId.create('user-1'),
    email: Email.create('jose@example.com'),
    passwordHash: PasswordHash.create('hashed-password'),
    profile: UserProfile.create({
      firstNames: 'Jose Manuel',
      lastNames: 'Maldonado Lopez',
      address: 'Main Street 123',
      phone: '+525512345678',
      departmentId: 'department-1',
    }),
    createdAt,
  });

const createHarness = (record: UserRecord | null = createRecord()) => {
  const findUnique = vi.fn(async (_args: unknown) => record);
  const upsert = vi.fn(async (_args: unknown): Promise<void> => {});

  const prisma = {
    user: {
      findUnique,
      upsert,
    },
  } as unknown as PrismaService;

  return {
    repository: new PrismaUserRepository(prisma),
    findUnique,
    upsert,
  };
};

describe('PrismaUserRepository', () => {
  describe('existsByEmail', () => {
    it('returns true when the email is registered', async () => {
      const { repository } = createHarness();

      expect(
        await repository.existsByEmail(Email.create('jose@example.com')),
      ).toBe(true);
    });

    it('returns false when the email is not registered', async () => {
      const { repository } = createHarness(null);

      expect(
        await repository.existsByEmail(Email.create('unknown@example.com')),
      ).toBe(false);
    });
  });

  describe('findByEmail', () => {
    it('returns the restored user when it exists', async () => {
      const { repository } = createHarness();

      const result = await repository.findByEmail(
        Email.create('jose@example.com'),
      );

      expect(result).toBeInstanceOf(User);
      expect(result?.userId.value).toBe('user-1');
      expect(result?.email.value).toBe('jose@example.com');
      expect(result?.passwordHash.value).toBe('hashed-password');
      expect(result?.profile.firstNames).toBe('Jose Manuel');
      expect(result?.profile.departmentId).toBe('department-1');
      expect(result?.role.value).toBe('USER');
      expect(result?.createdAt).toEqual(createdAt);
      expect(result?.updatedAt).toEqual(updatedAt);
    });

    it('returns null when the email does not exist', async () => {
      const { repository } = createHarness(null);

      expect(
        await repository.findByEmail(Email.create('unknown@example.com')),
      ).toBeNull();
    });
  });

  describe('findById', () => {
    it('returns the restored user using the provided ID', async () => {
      const { repository, findUnique } = createHarness(
        createRecord({ role: 'ADMIN' }),
      );

      const result = await repository.findById(UserId.create('user-1'));

      expect(findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
      });

      expect(result).toBeInstanceOf(User);
      expect(result?.role.isAdmin()).toBe(true);
    });

    it('returns null when the user does not exist', async () => {
      const { repository } = createHarness(null);

      expect(
        await repository.findById(UserId.create('unknown-user')),
      ).toBeNull();
    });
  });

  describe('save', () => {
    it('persists a new user using upsert', async () => {
      const { repository, upsert } = createHarness();

      await repository.save(createUser());

      expect(upsert).toHaveBeenCalledOnce();

      const args = upsert.mock.calls[0]?.[0] as {
        where: Record<string, unknown>;
        create: Record<string, unknown>;
      };

      expect(args.where).toEqual({ id: 'user-1' });

      expect(args.create).toEqual({
        id: 'user-1',
        email: 'jose@example.com',
        passwordHash: 'hashed-password',
        firstNames: 'Jose Manuel',
        lastNames: 'Maldonado Lopez',
        address: 'Main Street 123',
        phone: '+525512345678',
        departmentId: 'department-1',
        role: 'USER',
        createdAt,
        updatedAt: createdAt,
      });
    });

    it('does not overwrite the role when updating an existing user', async () => {
      const { repository, upsert } = createHarness();

      const user = User.restore({
        id: UserId.create('user-1'),
        email: Email.create('jose@example.com'),
        passwordHash: PasswordHash.create('hashed-password'),
        profile: UserProfile.create({
          firstNames: 'Jose Manuel',
          lastNames: 'Maldonado Lopez',
          address: 'Main Street 123',
          phone: '+525512345678',
          departmentId: 'department-1',
        }),
        role: UserRole.restore('ADMIN'),
        createdAt,
        updatedAt: createdAt,
      });

      user.updateProfile(
        UserProfile.create({
          firstNames: 'Jose Manuel',
          lastNames: 'Maldonado Lopez',
          address: 'New Address 456',
          phone: '+525512345678',
          departmentId: 'department-1',
        }),
        updatedAt,
      );

      await repository.save(user);

      const args = upsert.mock.calls[0]?.[0] as {
        update: Record<string, unknown>;
      };

      expect(args.update).toMatchObject({
        address: 'New Address 456',
        updatedAt,
      });

      expect(args.update).not.toHaveProperty('role');
      expect(args.update).not.toHaveProperty('createdAt');
    });
  });
});
