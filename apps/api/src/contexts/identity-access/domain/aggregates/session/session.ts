import { UserId } from '../../value-objects/user/user-id.js';
import { SessionId } from '../../value-objects/session/session-id.js';

const IDLE_TIMEOUT_MS = 30 * 60 * 1_000;
const ABSOLUTE_SESSION_DURATION_MS = 8 * 60 * 60 * 1_000;

export interface CreateSessionProps {
  id: SessionId;
  userId: UserId;
  createdAt: Date;
}

export interface RestoreSessionProps extends CreateSessionProps {
  lastActivityAt: Date;
  absoluteExpiresAt: Date;
  revokedAt: Date | null;
}

export const SESSION_ERROR_CODES = {
  INVALID_CREATED_AT: 'INVALID_CREATED_AT',
  INVALID_LAST_ACTIVITY_AT: 'INVALID_LAST_ACTIVITY_AT',
  INVALID_ABSOLUTE_EXPIRATION: 'INVALID_ABSOLUTE_EXPIRATION',
  INVALID_REVOCATION_TIME: 'INVALID_REVOCATION_TIME',
  INVALID_EVALUATION_TIME: 'INVALID_EVALUATION_TIME',
  INVALID_ABSOLUTE_EXPIRATION_DURATION: 'INVALID_ABSOLUTE_EXPIRATION_DURATION',
  ABSOLUTE_EXPIRATION_BEFORE_CREATION: 'ABSOLUTE_EXPIRATION_BEFORE_CREATION',
  LAST_ACTIVITY_BEFORE_CREATION: 'LAST_ACTIVITY_BEFORE_CREATION',
  LAST_ACTIVITY_AFTER_ABSOLUTE_EXPIRATION:
    'LAST_ACTIVITY_AFTER_ABSOLUTE_EXPIRATION',
  REVOCATION_BEFORE_LAST_ACTIVITY: 'REVOCATION_BEFORE_LAST_ACTIVITY',
  ACTIVITY_BEFORE_LAST_ACTIVITY: 'ACTIVITY_BEFORE_LAST_ACTIVITY',
  SESSION_ALREADY_REVOKED: 'SESSION_ALREADY_REVOKED',
  SESSION_NOT_ACTIVE: 'SESSION_NOT_ACTIVE',
} as const;

export type SessionErrorCode =
  (typeof SESSION_ERROR_CODES)[keyof typeof SESSION_ERROR_CODES];

export class SessionDomainError extends Error {
  constructor(
    readonly code: SessionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'SessionDomainError';
  }
}

export class Session {
  private lastActivityAtMilliseconds: number;
  private revokedAtMilliseconds: number | null;

  private constructor(
    private readonly id: SessionId,
    private readonly userIdValue: UserId,
    private readonly createdAtMilliseconds: number,
    lastActivityAtMilliseconds: number,
    private readonly absoluteExpiresAtMilliseconds: number,
    revokedAtMilliseconds: number | null,
  ) {
    this.lastActivityAtMilliseconds = lastActivityAtMilliseconds;
    this.revokedAtMilliseconds = revokedAtMilliseconds;
  }

  static create(props: CreateSessionProps): Session {
    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_CREATED_AT,
        'Session creation date must be valid.',
      );
    }

    return new Session(
      props.id,
      props.userId,
      createdAtMilliseconds,
      createdAtMilliseconds,
      createdAtMilliseconds + ABSOLUTE_SESSION_DURATION_MS,
      null,
    );
  }

  static restore(props: RestoreSessionProps): Session {
    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_CREATED_AT,
        'Session creation date must be valid.',
      );
    }

    const lastActivityAtMilliseconds = props.lastActivityAt.getTime();

    if (!Number.isFinite(lastActivityAtMilliseconds)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_LAST_ACTIVITY_AT,
        'Session last activity date must be valid.',
      );
    }

    const absoluteExpiresAtMilliseconds = props.absoluteExpiresAt.getTime();

    if (!Number.isFinite(absoluteExpiresAtMilliseconds)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_ABSOLUTE_EXPIRATION,
        'Session absolute expiration date must be valid.',
      );
    }

    if (
      absoluteExpiresAtMilliseconds !==
      createdAtMilliseconds + ABSOLUTE_SESSION_DURATION_MS
    ) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_ABSOLUTE_EXPIRATION_DURATION,
        'Session absolute expiration must be exactly eight hours after creation.',
      );
    }

    if (lastActivityAtMilliseconds < createdAtMilliseconds) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.LAST_ACTIVITY_BEFORE_CREATION,
        'Session activity cannot precede its creation date.',
      );
    }

    if (lastActivityAtMilliseconds >= absoluteExpiresAtMilliseconds) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.LAST_ACTIVITY_AFTER_ABSOLUTE_EXPIRATION,
        'Session activity cannot occur at or after absolute expiration.',
      );
    }

    let revokedAtMilliseconds: number | null = null;

    if (props.revokedAt !== null) {
      revokedAtMilliseconds = props.revokedAt.getTime();

      if (!Number.isFinite(revokedAtMilliseconds)) {
        throw new SessionDomainError(
          SESSION_ERROR_CODES.INVALID_REVOCATION_TIME,
          'Session revocation date must be valid.',
        );
      }

      if (revokedAtMilliseconds < lastActivityAtMilliseconds) {
        throw new SessionDomainError(
          SESSION_ERROR_CODES.REVOCATION_BEFORE_LAST_ACTIVITY,
          'Session revocation cannot precede its last activity.',
        );
      }
    }

    return new Session(
      props.id,
      props.userId,
      createdAtMilliseconds,
      lastActivityAtMilliseconds,
      absoluteExpiresAtMilliseconds,
      revokedAtMilliseconds,
    );
  }

  recordActivity(at: Date): void {
    const timestamp = at.getTime();

    if (!Number.isFinite(timestamp)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_LAST_ACTIVITY_AT,
        'Session activity date must be valid.',
      );
    }

    if (timestamp < this.lastActivityAtMilliseconds) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.ACTIVITY_BEFORE_LAST_ACTIVITY,
        'Session activity cannot precede its previous activity.',
      );
    }

    if (!this.isActiveAt(at)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.SESSION_NOT_ACTIVE,
        'An inactive or revoked session cannot record activity.',
      );
    }

    this.lastActivityAtMilliseconds = timestamp;
  }

  revoke(at: Date): void {
    if (this.revokedAtMilliseconds !== null) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.SESSION_ALREADY_REVOKED,
        'Session has already been revoked.',
      );
    }

    const timestamp = at.getTime();

    if (!Number.isFinite(timestamp)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_REVOCATION_TIME,
        'Session revocation date must be valid.',
      );
    }

    if (timestamp < this.lastActivityAtMilliseconds) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.REVOCATION_BEFORE_LAST_ACTIVITY,
        'Session revocation cannot precede its last activity.',
      );
    }

    this.revokedAtMilliseconds = timestamp;
  }

  isActiveAt(at: Date): boolean {
    const timestamp = at.getTime();

    if (!Number.isFinite(timestamp)) {
      throw new SessionDomainError(
        SESSION_ERROR_CODES.INVALID_EVALUATION_TIME,
        'Session evaluation date must be valid.',
      );
    }

    if (this.revokedAtMilliseconds !== null) {
      return false;
    }

    if (timestamp < this.createdAtMilliseconds) {
      return false;
    }

    const idleExpiresAt = this.lastActivityAtMilliseconds + IDLE_TIMEOUT_MS;

    return (
      timestamp < idleExpiresAt &&
      timestamp < this.absoluteExpiresAtMilliseconds
    );
  }

  get sessionId(): SessionId {
    return this.id;
  }

  get userId(): UserId {
    return this.userIdValue;
  }

  get createdAt(): Date {
    return new Date(this.createdAtMilliseconds);
  }

  get lastActivityAt(): Date {
    return new Date(this.lastActivityAtMilliseconds);
  }

  get absoluteExpiresAt(): Date {
    return new Date(this.absoluteExpiresAtMilliseconds);
  }

  get revokedAt(): Date | null {
    return this.revokedAtMilliseconds === null
      ? null
      : new Date(this.revokedAtMilliseconds);
  }

  get isRevoked(): boolean {
    return this.revokedAtMilliseconds !== null;
  }
}
