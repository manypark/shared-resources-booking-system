import { describe, expect, it } from 'vitest';

import { Email } from './email.js';
import { PasswordHash } from './password-hash.js';
import { UserId } from './user-id.js';
import { UserProfile } from './user-profile.js';
import { USER_ROLE, UserRole } from './user-role.js';

describe('UserId', () => {
  it('creates a valid user ID', () => {
    expect(UserId.create('user-1').value).toBe('user-1');
  });

  it('rejects an empty user ID', () => {
    expect(() => UserId.create('  ')).toThrow();
  });

  it('compares user IDs', () => {
    expect(UserId.create('user-1').equals(UserId.create('user-1'))).toBe(true);
  });
});

describe('Email', () => {
  it('normalizes email to lowercase', () => {
    expect(Email.create(' USER@EXAMPLE.COM ').value).toBe('user@example.com');
  });

  it('rejects an invalid email', () => {
    expect(() => Email.create('invalid-email')).toThrow();
  });

  it('compares normalized emails', () => {
    expect(
      Email.create('USER@example.com').equals(Email.create('user@example.com')),
    ).toBe(true);
  });
});

describe('PasswordHash', () => {
  it('creates a password hash', () => {
    expect(PasswordHash.create('hashed-password').value).toBe(
      'hashed-password',
    );
  });

  it('rejects an empty password hash', () => {
    expect(() => PasswordHash.create('  ')).toThrow();
  });
});

describe('UserProfile', () => {
  const validProfile = {
    firstNames: 'John Michael',
    lastNames: 'Smith Doe',
    address: 'Main Street 123',
    phone: '+525512345678',
    departmentId: 'department-1',
  };

  it('creates a valid user profile', () => {
    const profile = UserProfile.create(validProfile);

    expect(profile.firstNames).toBe('John Michael');
    expect(profile.lastNames).toBe('Smith Doe');
    expect(profile.departmentId).toBe('department-1');
  });

  it('trims profile fields', () => {
    const profile = UserProfile.create({
      ...validProfile,
      firstNames: ' John ',
    });

    expect(profile.firstNames).toBe('John');
  });

  it('rejects a profile with an empty required field', () => {
    expect(() =>
      UserProfile.create({
        ...validProfile,
        phone: ' ',
      }),
    ).toThrow();
  });

  it('compares profiles', () => {
    expect(
      UserProfile.create(validProfile).equals(UserProfile.create(validProfile)),
    ).toBe(true);
  });
});

describe('UserRole', () => {
  it('assigns USER as the registration role', () => {
    expect(UserRole.user().value).toBe(USER_ROLE.USER);
  });

  it('restores an ADMIN role', () => {
    expect(UserRole.restore(USER_ROLE.ADMIN).isAdmin()).toBe(true);
  });

  it('rejects unsupported roles', () => {
    expect(() => UserRole.restore('SUPER_ADMIN')).toThrow();
  });
});
