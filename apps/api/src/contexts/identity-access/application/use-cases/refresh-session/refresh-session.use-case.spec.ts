import { describe, expect, it, vi } from 'vitest';
import { User } from '../../../domain/aggregates/user/user.js';
import { Email } from '../../../domain/value-objects/user/email.js';
import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { Session } from '../../../domain/aggregates/session/session.js';
import type { RefreshTokenStore } from '../../contracts/refresh-token-store.js';
import { SessionId } from '../../../domain/value-objects/session/session-id.js';
import { UserProfile } from '../../../domain/value-objects/user/user-profile.js';
import type { RefreshTokenHasher } from '../../contracts/refresh-token-hasher.js';
import type { Clock } from '../../../../../shared/application/contracts/clock.js';
import { PasswordHash } from '../../../domain/value-objects/user/password-hash.js';
import type { RefreshTokenFactory } from '../../contracts/refresh-token-factory.js';
import type { UserRepository } from '../../../domain/repositories/user.repository.js';
import type { SessionRepository } from '../../../domain/repositories/session.repository.js';
import { InvalidRefreshTokenError, RefreshSessionUseCase } from './refresh-session.use-case.js';
import type { IdentityAccessUnitOfWork } from '../../contracts/identity-access-unit-of-work.js';
import type { RotateRefreshTokenInput, RotateRefreshTokenResult } from '../../contracts/refresh-token-store.js';
import { AccessTokenIssuer } from '../../contracts/access-token-issue.js';

const now = new Date('2026-12-11T08:00:00-06:00');

const user = User.register({
  id: UserId.create('user-1'),
  email: Email.create('user@example.com'),
  passwordHash: PasswordHash.create('stored-hash'),
  profile: UserProfile.create({
    firstNames: 'Jose Manuel',
    lastNames: 'Maldonado Lopez',
    address: 'Main Street 123',
    phone: '+525512345678',
    departmentId: 'department-1',
  }),
  createdAt: new Date('2026-12-10T08:00:00-06:00'),
});

const createHarness = (
  options: {
    tokenStatus?: 'ACTIVE' | 'ROTATED' | 'REVOKED';
    rotationResult?: RotateRefreshTokenResult;
    sessionCreatedAt?: Date;
    sessionExists?: boolean;
    userExists?: boolean;
    tokenExists?: boolean;
  } = {},
) => {
  const session = options.sessionExists === false
    ? null
    : Session.create({
        id: SessionId.create('session-1'),
        userId: UserId.create('user-1'),
        createdAt:
          options.sessionCreatedAt ??
          new Date('2026-12-11T07:45:00-06:00'),
      });

  const storedToken = {
    tokenHash: 'hashed-presented-token',
    familyId: 'family-1',
    sessionId: 'session-1',
    expiresAt:
      session?.absoluteExpiresAt ??
      new Date('2026-12-11T15:45:00-06:00'),
    status: options.tokenStatus ?? 'ACTIVE',
  } as const;

  const findByHash = vi.fn(async () =>
    options.tokenExists === false ? null : storedToken,
  );

  const rotate = vi.fn(
    async (
      _input: RotateRefreshTokenInput,
    ): Promise<RotateRefreshTokenResult> =>
      options.rotationResult ?? { status: 'ROTATED' },
  );

  const revokeSession = vi.fn(async () => {});

  const findSessionById = vi.fn(async () => session);

  const saveSession = vi.fn(async (_session: Session) => {});

  const findUserById = vi.fn(async () =>
    options.userExists === false ? null : user,
  );

  const sessions: SessionRepository = {
    findById: findSessionById,
    save: saveSession,
  };

  const users: UserRepository = {
    findById: findUserById,
    findByEmail: vi.fn(),
    existsByEmail: vi.fn(),
    save: vi.fn(),
  };

  const refreshTokens: RefreshTokenStore = {
    save: vi.fn(async () => {}),
    findByHash,
    rotate,
    revokeSession,
  };

  const unitOfWork: IdentityAccessUnitOfWork = {
    execute: async (operation) =>
      operation({
        sessions,
        refreshTokens,
      }),
  };

  const hasher: RefreshTokenHasher = {
    hash: vi.fn(async () => 'hashed-presented-token'),
  };

  const factory: RefreshTokenFactory = {
    generate: vi.fn(async () => ({
      value: 'new-raw-refresh-token',
      tokenHash: 'new-hashed-refresh-token',
    })),
  };

  const tokenIssuer: AccessTokenIssuer = {
    issue: vi.fn(async () => 'new-access-token'),
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const useCase = new RefreshSessionUseCase(
    users,
    sessions,
    refreshTokens,
    hasher,
    factory,
    tokenIssuer,
    unitOfWork,
    clock,
  );

  return {
    useCase,
    session,
    findByHash,
    findSessionById,
    findUserById,
    rotate,
    revokeSession,
    saveSession,
  };
};

describe('RefreshSessionUseCase', () => {
  it('rotates the refresh token and issues a new access token', async () => {
    const harness = createHarness();

    const result = await harness.useCase.execute({
      refreshToken: 'presented-refresh-token',
    });

    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-raw-refresh-token');

    expect(harness.findByHash).toHaveBeenCalledOnce();
    expect(harness.findSessionById).toHaveBeenCalledOnce();
    expect(harness.findUserById).toHaveBeenCalledOnce();

    expect(harness.rotate).toHaveBeenCalledOnce();
    expect(harness.saveSession).toHaveBeenCalledWith(harness.session);

    const rotationInput = harness.rotate.mock.calls[0]?.[0];

    expect(rotationInput?.currentTokenHash).toBe(
      'hashed-presented-token',
    );
    expect(rotationInput?.replacement.tokenHash).toBe(
      'new-hashed-refresh-token',
    );
    expect(rotationInput?.replacement.familyId).toBe('family-1');
    expect(rotationInput?.replacement.sessionId).toBe('session-1');
    expect(rotationInput?.replacement.expiresAt).toEqual(
      harness.session?.absoluteExpiresAt,
    );

    expect(harness.session?.lastActivityAt).toEqual(now);
  });

  it('rejects an unknown refresh token', async () => {
    const harness = createHarness({
      tokenExists: false,
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'unknown-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.findSessionById).not.toHaveBeenCalled();
    expect(harness.rotate).not.toHaveBeenCalled();
  });

  it('rejects a revoked refresh token', async () => {
    const harness = createHarness({
      tokenStatus: 'REVOKED',
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'revoked-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.findSessionById).not.toHaveBeenCalled();
    expect(harness.rotate).not.toHaveBeenCalled();
  });

  it('revokes the session when an already rotated token is reused', async () => {
    const harness = createHarness({
      tokenStatus: 'ROTATED',
      rotationResult: {
        status: 'REUSE_DETECTED',
        familyId: 'family-1',
        sessionId: 'session-1',
      },
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'reused-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.rotate).toHaveBeenCalledOnce();
    expect(harness.session?.isRevoked).toBe(true);
    expect(harness.saveSession).toHaveBeenCalledWith(harness.session);
  });

  it('revokes an expired session and its refresh tokens', async () => {
    const harness = createHarness({
      sessionCreatedAt: new Date('2026-12-11T07:20:00-06:00'),
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'expired-session-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.session?.isRevoked).toBe(true);
    expect(harness.revokeSession).toHaveBeenCalledWith(
      'session-1',
      now,
    );
    expect(harness.saveSession).toHaveBeenCalledWith(harness.session);
    expect(harness.rotate).not.toHaveBeenCalled();
  });

  it('revokes refresh tokens when the associated session does not exist', async () => {
    const harness = createHarness({
      sessionExists: false,
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'orphan-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.revokeSession).toHaveBeenCalledWith(
      'session-1',
      now,
    );
    expect(harness.rotate).not.toHaveBeenCalled();
  });

  it('rejects refresh when the associated user does not exist', async () => {
    const harness = createHarness({
      userExists: false,
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'orphan-user-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.session?.isRevoked).toBe(true);
    expect(harness.revokeSession).toHaveBeenCalledOnce();
    expect(harness.rotate).not.toHaveBeenCalled();
  });

  it('rejects when the store reports a rotation failure', async () => {
    const harness = createHarness({
      rotationResult: {
        status: 'REJECTED',
      },
    });

    await expect(
      harness.useCase.execute({
        refreshToken: 'invalidated-token',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.saveSession).not.toHaveBeenCalled();
    expect(harness.session?.isRevoked).toBe(false);
  });

  it('rejects an empty refresh token', async () => {
    const harness = createHarness();

    await expect(
      harness.useCase.execute({
        refreshToken: '',
      }),
    ).rejects.toBeInstanceOf(InvalidRefreshTokenError);

    expect(harness.findByHash).not.toHaveBeenCalled();
  });
});
