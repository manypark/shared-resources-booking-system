import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { UserRepository } from '../../../domain/repositories/user.repository.js';
import { SessionRepository } from '../../../domain/repositories/session.repository.js';
import { SessionId } from '../../../domain/value-objects/session/session-id.js';
import { RefreshTokenStore } from '../../contracts/refresh-token-store.js';
import { AccessTokenIssuer } from '../../contracts/access-token-issue.js';
import { RefreshTokenHasher } from '../../contracts/refresh-token-hasher.js';
import { RefreshTokenFactory } from '../../contracts/refresh-token-factory.js';
import { IdentityAccessUnitOfWork } from '../../contracts/identity-access-unit-of-work.js';

export interface RefreshSessionInput {
  readonly refreshToken: string;
}

export interface RefreshSessionOutput {
  readonly accessToken: string;
  readonly refreshToken: string;
}

export class InvalidRefreshTokenError extends Error {
  constructor() {
    super('Refresh token is invalid or expired.');
    this.name = 'InvalidRefreshTokenError';
  }
}

export class RefreshSessionUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly refreshTokenStore: RefreshTokenStore,
    private readonly refreshTokenHasher: RefreshTokenHasher,
    private readonly refreshTokenFactory: RefreshTokenFactory,
    private readonly accessTokenIssuer: AccessTokenIssuer,
    private readonly unitOfWork: IdentityAccessUnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute( input: RefreshSessionInput ): Promise<RefreshSessionOutput> {

    if (!input.refreshToken) {
      throw new InvalidRefreshTokenError();
    }

    const tokenHash = await this.refreshTokenHasher.hash(
      input.refreshToken,
    );

    const storedToken = await this.refreshTokenStore.findByHash(tokenHash);

    if (!storedToken || storedToken.status === 'REVOKED') {
      throw new InvalidRefreshTokenError();
    }

    const now = this.clock.now();

    const sessionId = SessionId.create(storedToken.sessionId);

    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      await this.revokeSessionAndTokens(
        storedToken.sessionId,
        null,
        now,
      );

      throw new InvalidRefreshTokenError();
    }

    const tokenExpiration = storedToken.expiresAt.getTime();

    if (
      !Number.isFinite(tokenExpiration) ||
      tokenExpiration <= now.getTime() ||
      !session.isActiveAt(now)
    ) {
      await this.revokeSessionAndTokens(
        storedToken.sessionId,
        session,
        now,
      );

      throw new InvalidRefreshTokenError();
    }

    const user = await this.userRepository.findById(
      session.userId,
    );

    if (!user) {
      await this.revokeSessionAndTokens(
        storedToken.sessionId,
        session,
        now,
      );

      throw new InvalidRefreshTokenError();
    }

    const replacementToken =
      await this.refreshTokenFactory.generate();

    const accessToken = await this.accessTokenIssuer.issue({
      userId: user.userId.value,
      sessionId: session.sessionId.value,
      role: user.role.value,
    });

    const rotationResult = await this.unitOfWork.execute(
      async (transaction) => {
        const result = await transaction.refreshTokens.rotate({
          currentTokenHash: tokenHash,
          replacement: {
            tokenHash: replacementToken.tokenHash,
            familyId: storedToken.familyId,
            sessionId: storedToken.sessionId,
            expiresAt: session.absoluteExpiresAt,
          },
          rotatedAt: now,
        });

        if (result.status === 'ROTATED') {
          session.recordActivity(now);

          await transaction.sessions.save(session);
        }

        if (result.status === 'REUSE_DETECTED') {
          if (!session.isRevoked) {
            session.revoke(now);
          }

          await transaction.sessions.save(session);
        }

        return result;
      },
    );

    if (rotationResult.status !== 'ROTATED') {
      throw new InvalidRefreshTokenError();
    }

    return {
      accessToken,
      refreshToken: replacementToken.value,
    };
  }

  private async revokeSessionAndTokens(
    sessionId: string,
    session: Awaited<ReturnType<SessionRepository['findById']>>,
    now: Date,
  ): Promise<void> {
    await this.unitOfWork.execute(async (transaction) => {
      await transaction.refreshTokens.revokeSession(sessionId, now);

      if (session && !session.isRevoked) {
        session.revoke(now);

        await transaction.sessions.save(session);
      }
    });
  }
}
