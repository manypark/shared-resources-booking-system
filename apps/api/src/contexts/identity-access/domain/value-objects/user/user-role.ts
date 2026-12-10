export const USER_ROLE = {
  USER: 'USER',
  ADMIN: 'ADMIN',
} as const;

export type UserRoleValue = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export class InvalidUserRoleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidUserRoleError';
  }
}

export class UserRole {
  private constructor(private readonly role: UserRoleValue) {}

  static user(): UserRole {
    return new UserRole(USER_ROLE.USER);
  }

  static restore(value: string): UserRole {
    if (!Object.values(USER_ROLE).includes(value as UserRoleValue)) {
      throw new InvalidUserRoleError(`Invalid user role: ${value}`);
    }

    return new UserRole(value as UserRoleValue);
  }

  get value(): UserRoleValue {
    return this.role;
  }

  isAdmin(): boolean {
    return this.role === USER_ROLE.ADMIN;
  }

  isUser(): boolean {
    return this.role === USER_ROLE.USER;
  }

  equals(other: UserRole): boolean {
    return this.role === other.role;
  }
}
