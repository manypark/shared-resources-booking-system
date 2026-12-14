import { describe, expect, it, vi } from 'vitest';
import { LogoutSessionUseCase } from './logout-session.use-case.js';
import { SessionOwnershipMismatchError } from '../../errors/identity-access.errors.js';
import { Session } from '../../../domain/aggregates/session/session.js';
import { SessionId } from '../../../domain/value-objects/session/session-id.js';
import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { SessionRepository } from '../../../domain/repositories/session.repository.js';
import { RefreshTokenStore } from '../../contracts/refresh-token-store.js';
import { IdentityAccessUnitOfWork } from '../../contracts/identity-access-unit-of-work.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';

const now = new Date('2026-12-11T09:00:00-06:00');

const actor: AuthenticatedActor = {
  userId: 'user-1',
  sessionId: 'session-1',
  role: 'USER',
};

const createSession = (userId = 'user-1'): Session =>
  Session.create({
    id: SessionId.create('session-1'),
    userId: UserId.create(userId),
    createdAt: new Date('2026-12-11T08:00:00-06:00'),
  });

const createHarness = (session: Session | null) => {
  const findById = vi.fn(
    async (_id: SessionId): Promise<Session | null> => session,
  );

  const save = vi.fn(async (_session: Session): Promise<void> => {});

  const revokeSession = vi.fn(async (
    _sessionId: string,
    _revokedAt: Date,
  ): Promise<void> => {});

  const sessions: SessionRepository = {
    findById,
    save,
  };

  const refreshTokens = {
    save: vi.fn(),
    findByHash: vi.fn(),
    rotate: vi.fn(),
    revokeSession,
  } as unknown as RefreshTokenStore;

  const unitOfWork: IdentityAccessUnitOfWork = {
    execute: async (operation) =>
      operation({
        sessions,
        refreshTokens,
      }),
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const useCase = new LogoutSessionUseCase(unitOfWork, clock);

  return {
    useCase,
    findById,
    save,
    revokeSession,
  };
};

describe('LogoutSessionUseCase', () => {
  it('revokes the session and its refresh tokens', async () => {
    const session = createSession();

    const {
      useCase,
      findById,
      save,
      revokeSession,
    } = createHarness(session);

    await useCase.execute({ actor });

    expect(findById).toHaveBeenCalledOnce();
    expect(session.isRevoked).toBe(true);
    expect(session.revokedAt).toEqual(now);
    expect(save).toHaveBeenCalledWith(session);
    expect(revokeSession).toHaveBeenCalledWith('session-1', now);
  });

  it('does not revoke a session belonging to another user', async () => {
    const session = createSession('user-2');

    const {
      useCase,
      save,
      revokeSession,
    } = createHarness(session);

    await expect(
      useCase.execute({ actor }),
    ).rejects.toBeInstanceOf(SessionOwnershipMismatchError);

    expect(session.isRevoked).toBe(false);
    expect(save).not.toHaveBeenCalled();
    expect(revokeSession).not.toHaveBeenCalled();
  });

  it('does not revoke an already revoked session again', async () => {
    const session = createSession();

    session.revoke(new Date('2026-12-11T08:30:00-06:00'));

    const {
      useCase,
      save,
      revokeSession,
    } = createHarness(session);

    await useCase.execute({ actor });

    expect(session.isRevoked).toBe(true);
    expect(save).not.toHaveBeenCalled();
    expect(revokeSession).toHaveBeenCalledWith('session-1', now);
  });

  it('revokes refresh tokens even when the session record is missing', async () => {
    const {
      useCase,
      save,
      revokeSession,
    } = createHarness(null);

    await useCase.execute({ actor });

    expect(save).not.toHaveBeenCalled();
    expect(revokeSession).toHaveBeenCalledWith('session-1', now);
  });
});
