import { describe, expect, it, vi } from 'vitest';
import {
  AuthenticateUserUseCase,
  InvalidCredentialsError,
} from './authenticate-user.use-case.js';
import { UserRepository } from '../../../domain/repositories/user.repository.js';
import { User } from '../../../domain/aggregates/user/user.js';
import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { Email } from '../../../domain/value-objects/user/email.js';
import { PasswordHash } from '../../../domain/value-objects/user/password-hash.js';
import { UserProfile } from '../../../domain/value-objects/user/user-profile.js';
import { Session } from '../../../domain/aggregates/session/session.js';
import { SessionRepository } from '../../../domain/repositories/session.repository.js';
import { RefreshTokenStore } from '../../contracts/refresh-token-store.js';
import { PasswordVerifier } from '../../contracts/password-verifier.js';
import { AccessTokenIssuer } from '../../contracts/access-token-issue.js';
import { RefreshTokenFactory } from '../../contracts/refresh-token-factory.js';
import { IdentityAccessUnitOfWork } from '../../contracts/identity-access-unit-of-work.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';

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
  createdAt: now,
});

const createHarness = (
  options: {
    user?: User | null;
    passwordMatches?: boolean;
  } = {},
) => {
  const selectedUser = options.user === undefined ? user : options.user;

  const findByEmail = vi.fn(async (_email: Email): Promise<User | null> =>
    selectedUser,
  );

  const verify = vi.fn(async () => options.passwordMatches ?? true);

  const issue = vi.fn(async () => 'signed-access-token');

  const generate = vi.fn(async () => ({
    value: 'raw-refresh-token',
    tokenHash: 'hashed-refresh-token',
  }));

  let savedSession: Session | undefined;

  let savedRefreshToken:
    | {
        tokenHash: string;
        familyId: string;
        sessionId: string;
        expiresAt: Date;
      }
    | undefined;

  const sessions: SessionRepository = {
    findById: vi.fn(),
    save: vi.fn(async (session: Session) => {
      savedSession = session;
    }),
  };

  const refreshTokens = {
    save: vi.fn(async (token) => {
      savedRefreshToken = token;
    }),
    rotate: vi.fn(),
    revokeSession: vi.fn(),
  } as unknown as RefreshTokenStore;

  const unitOfWork: IdentityAccessUnitOfWork = {
    execute: async (operation) =>
      operation({
        sessions,
        refreshTokens,
      }),
  };

  const ids = ['session-1', 'family-1'];
  let idIndex = 0;

  const idGenerator: IdGenerator = {
    generate: () => ids[idIndex++]!,
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const userRepository = {
    findByEmail,
    existsByEmail: vi.fn(),
    save: vi.fn(),
    findById: vi.fn(),
  } as UserRepository;

  const passwordVerifier: PasswordVerifier = { verify };
  const accessTokenIssuer: AccessTokenIssuer = { issue };
  const refreshTokenFactory: RefreshTokenFactory = { generate };

  const useCase = new AuthenticateUserUseCase(
    userRepository,
    passwordVerifier,
    accessTokenIssuer,
    refreshTokenFactory,
    unitOfWork,
    clock,
    idGenerator,
  );

  return {
    useCase,
    findByEmail,
    verify,
    issue,
    generate,
    sessions,
    savedSession: () => savedSession,
    savedRefreshToken: () => savedRefreshToken,
  };
};

describe('AuthenticateUserUseCase', () => {
  const input = {
    email: 'USER@example.com',
    password: 'correct-password',
  };

  it('authenticates a user and creates a session', async () => {
    const harness = createHarness();

    const result = await harness.useCase.execute(input);

    expect(result.userId).toBe('user-1');
    expect(result.sessionId).toBe('session-1');
    expect(result.accessToken).toBe('signed-access-token');
    expect(result.refreshToken).toBe('raw-refresh-token');

    expect(harness.findByEmail).toHaveBeenCalledOnce();
    expect(harness.verify).toHaveBeenCalledWith(
      'correct-password',
      'stored-hash',
    );
    expect(harness.issue).toHaveBeenCalledOnce();
    expect(harness.generate).toHaveBeenCalledOnce();

    expect(harness.savedSession()?.isActiveAt(now)).toBe(true);
    expect(harness.savedRefreshToken()?.tokenHash).toBe(
      'hashed-refresh-token',
    );
    expect(harness.savedRefreshToken()?.sessionId).toBe('session-1');
    expect(harness.savedRefreshToken()?.familyId).toBe('family-1');
    expect(harness.savedRefreshToken()?.expiresAt).toEqual(
      new Date('2026-12-11T16:00:00-06:00'),
    );
  });

  it('rejects an unknown user with generic credentials error', async () => {
    const harness = createHarness({ user: null });

    await expect(
      harness.useCase.execute(input),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(harness.verify).not.toHaveBeenCalled();
    expect(harness.issue).not.toHaveBeenCalled();
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('rejects an incorrect password with generic credentials error', async () => {
    const harness = createHarness({ passwordMatches: false });

    await expect(
      harness.useCase.execute(input),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(harness.issue).not.toHaveBeenCalled();
    expect(harness.generate).not.toHaveBeenCalled();
  });

  it('does not persist a session when credentials are invalid', async () => {
    const harness = createHarness({ passwordMatches: false });

    await expect(
      harness.useCase.execute(input),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);

    expect(harness.sessions.save).not.toHaveBeenCalled();
  });

  it('does not expose a refresh token hash to the client', async () => {
    const harness = createHarness();

    const result = await harness.useCase.execute(input);

    expect(result.refreshToken).toBe('raw-refresh-token');
    expect(result.refreshToken).not.toBe(
      harness.savedRefreshToken()?.tokenHash,
    );
  });
});
