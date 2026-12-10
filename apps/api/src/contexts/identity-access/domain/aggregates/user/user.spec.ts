import { User } from './user.js';
import {
  Email,
  PasswordHash,
  UserId,
  UserProfile,
  UserRole,
  USER_ROLE,
} from '../../value-objects/user/index.js';

const createdAt = new Date('2026-12-10T08:00:00-06:00');

const validProps = {
  id: UserId.create('user-1'),
  email: Email.create('user@example.com'),
  passwordHash: PasswordHash.create('hashed-password'),
  profile: UserProfile.create({
    firstNames: 'John Michael',
    lastNames: 'Smith Doe',
    address: 'Main Street 123',
    phone: '+525512345678',
    departmentId: 'department-1',
  }),
  createdAt,
};

const createUser = (): User => User.register(validProps);

describe('User', () => {
  it('registers a user with USER role', () => {
    const user = createUser();

    expect(user.role.value).toBe(USER_ROLE.USER);
  });

  it('initializes creation and update dates equally', () => {
    const user = createUser();

    expect(user.createdAt).toEqual(createdAt);
    expect(user.updatedAt).toEqual(createdAt);
  });

  it('registers with the supplied identity and profile', () => {
    const user = createUser();

    expect(user.userId.value).toBe('user-1');
    expect(user.email.value).toBe('user@example.com');
    expect(user.profile.firstNames).toBe('John Michael');
    expect(user.passwordHash.value).toBe('hashed-password');
  });

  it('rejects an invalid creation date', () => {
    expect(() =>
      User.register({
        ...validProps,
        createdAt: new Date('invalid'),
      }),
    ).toThrow(/creation date must be valid/);
  });

  it('restores an existing ADMIN user', () => {
    const updatedAt = new Date('2026-12-10T09:00:00-06:00');

    const user = User.restore({
      ...validProps,
      role: UserRole.restore(USER_ROLE.ADMIN),
      updatedAt,
    });

    expect(user.role.isAdmin()).toBe(true);
    expect(user.updatedAt).toEqual(updatedAt);
  });

  it('restores an existing USER', () => {
    const user = User.restore({
      ...validProps,
      role: UserRole.user(),
      updatedAt: createdAt,
    });

    expect(user.role.isUser()).toBe(true);
  });

  it('rejects an invalid update date during restoration', () => {
    expect(() =>
      User.restore({
        ...validProps,
        role: UserRole.user(),
        updatedAt: new Date('invalid'),
      }),
    ).toThrow(/update date must be valid/);
  });

  it('rejects an update date before creation during restoration', () => {
    expect(() =>
      User.restore({
        ...validProps,
        role: UserRole.user(),
        updatedAt: new Date('2026-12-10T07:00:00-06:00'),
      }),
    ).toThrow(/cannot precede its creation date/);
  });

  it('changes the email and updates the modification date', () => {
    const user = createUser();
    const updatedAt = new Date('2026-12-10T09:00:00-06:00');

    user.changeEmail(Email.create('NEW@example.com'), updatedAt);

    expect(user.email.value).toBe('new@example.com');
    expect(user.updatedAt).toEqual(updatedAt);
  });

  it('changes the password hash', () => {
    const user = createUser();

    user.changePasswordHash(
      PasswordHash.create('new-hashed-password'),
      new Date('2026-12-10T09:00:00-06:00'),
    );

    expect(user.passwordHash.value).toBe('new-hashed-password');
  });

  it('updates the user profile', () => {
    const user = createUser();

    user.updateProfile(
      UserProfile.create({
        firstNames: 'Jane',
        lastNames: 'Doe',
        address: 'New Street 456',
        phone: '+525598765432',
        departmentId: 'department-2',
      }),
      new Date('2026-12-10T09:00:00-06:00'),
    );

    expect(user.profile.firstNames).toBe('Jane');
    expect(user.profile.departmentId).toBe('department-2');
  });

  it('rejects an invalid operation date', () => {
    const user = createUser();

    expect(() =>
      user.changeEmail(Email.create('new@example.com'), new Date('invalid')),
    ).toThrow(/operation date must be valid/);
  });

  it('rejects an operation before the last update', () => {
    const user = createUser();

    user.changeEmail(
      Email.create('new@example.com'),
      new Date('2026-12-10T10:00:00-06:00'),
    );

    expect(() =>
      user.updateProfile(
        validProps.profile,
        new Date('2026-12-10T09:00:00-06:00'),
      ),
    ).toThrow(/cannot precede its last update/);
  });
});
