import {
  Email,
  PasswordHash,
  UserId,
  UserProfile,
  UserRole,
} from '../../value-objects/user/index.js';

export interface RegisterUserProps {
  id: UserId;
  email: Email;
  passwordHash: PasswordHash;
  profile: UserProfile;
  createdAt: Date;
}

export interface RestoreUserProps extends RegisterUserProps {
  role: UserRole;
  updatedAt: Date;
}

export const USER_ERROR_CODES = {
  INVALID_CREATED_AT: 'INVALID_CREATED_AT',
  INVALID_UPDATED_AT: 'INVALID_UPDATED_AT',
  UPDATED_AT_BEFORE_CREATED_AT: 'UPDATED_AT_BEFORE_CREATED_AT',
  INVALID_OPERATION_TIME: 'INVALID_OPERATION_TIME',
  OPERATION_TIME_BEFORE_LAST_UPDATE: 'OPERATION_TIME_BEFORE_LAST_UPDATE',
} as const;

export type UserErrorCode =
  (typeof USER_ERROR_CODES)[keyof typeof USER_ERROR_CODES];

export class UserDomainError extends Error {
  constructor(
    readonly code: UserErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'UserDomainError';
  }
}

export class User {
  private emailValue: Email;
  private passwordHashValue: PasswordHash;
  private profileValue: UserProfile;

  private constructor(
    private readonly id: UserId,
    email: Email,
    passwordHash: PasswordHash,
    profile: UserProfile,
    private readonly roleValue: UserRole,
    private readonly createdAtMilliseconds: number,
    updatedAtMilliseconds: number,
  ) {
    this.emailValue = email;
    this.passwordHashValue = passwordHash;
    this.profileValue = profile;
    this.updatedAtMilliseconds = updatedAtMilliseconds;
  }

  private updatedAtMilliseconds: number;

  static register(props: RegisterUserProps): User {
    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new UserDomainError(
        USER_ERROR_CODES.INVALID_CREATED_AT,
        'User creation date must be valid.',
      );
    }

    return new User(
      props.id,
      props.email,
      props.passwordHash,
      props.profile,
      UserRole.user(),
      createdAtMilliseconds,
      createdAtMilliseconds,
    );
  }

  static restore(props: RestoreUserProps): User {
    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new UserDomainError(
        USER_ERROR_CODES.INVALID_CREATED_AT,
        'User creation date must be valid.',
      );
    }

    const updatedAtMilliseconds = props.updatedAt.getTime();

    if (!Number.isFinite(updatedAtMilliseconds)) {
      throw new UserDomainError(
        USER_ERROR_CODES.INVALID_UPDATED_AT,
        'User update date must be valid.',
      );
    }

    if (updatedAtMilliseconds < createdAtMilliseconds) {
      throw new UserDomainError(
        USER_ERROR_CODES.UPDATED_AT_BEFORE_CREATED_AT,
        'User update date cannot precede its creation date.',
      );
    }

    return new User(
      props.id,
      props.email,
      props.passwordHash,
      props.profile,
      props.role,
      createdAtMilliseconds,
      updatedAtMilliseconds,
    );
  }

  changeEmail(email: Email, at: Date): void {
    const operationTime = this.validateOperationTime(at);

    this.emailValue = email;
    this.updatedAtMilliseconds = operationTime;
  }

  changePasswordHash(passwordHash: PasswordHash, at: Date): void {
    const operationTime = this.validateOperationTime(at);

    this.passwordHashValue = passwordHash;
    this.updatedAtMilliseconds = operationTime;
  }

  updateProfile(profile: UserProfile, at: Date): void {
    const operationTime = this.validateOperationTime(at);

    this.profileValue = profile;
    this.updatedAtMilliseconds = operationTime;
  }

  private validateOperationTime(at: Date): number {
    const timestamp = at.getTime();

    if (!Number.isFinite(timestamp)) {
      throw new UserDomainError(
        USER_ERROR_CODES.INVALID_OPERATION_TIME,
        'User operation date must be valid.',
      );
    }

    if (timestamp < this.updatedAtMilliseconds) {
      throw new UserDomainError(
        USER_ERROR_CODES.OPERATION_TIME_BEFORE_LAST_UPDATE,
        'User operation date cannot precede its last update.',
      );
    }

    return timestamp;
  }

  get userId(): UserId {
    return this.id;
  }

  get email(): Email {
    return this.emailValue;
  }

  get passwordHash(): PasswordHash {
    return this.passwordHashValue;
  }

  get profile(): UserProfile {
    return this.profileValue;
  }

  get role(): UserRole {
    return this.roleValue;
  }

  get createdAt(): Date {
    return new Date(this.createdAtMilliseconds);
  }

  get updatedAt(): Date {
    return new Date(this.updatedAtMilliseconds);
  }
}
