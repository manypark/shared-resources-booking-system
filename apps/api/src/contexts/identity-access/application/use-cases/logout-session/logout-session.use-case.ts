import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { SessionId } from '../../../domain/value-objects/session/session-id.js';
import { SessionOwnershipMismatchError } from '../../errors/identity-access.errors.js';
import { IdentityAccessUnitOfWork } from '../../contracts/identity-access-unit-of-work.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';

export interface LogoutSessionInput {
  readonly actor: AuthenticatedActor;
}

export class LogoutSessionUseCase {
    
  constructor(
    private readonly unitOfWork: IdentityAccessUnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(input: LogoutSessionInput): Promise<void> {
    const sessionId = SessionId.create(input.actor.sessionId);
    const userId = UserId.create(input.actor.userId);
    const now = this.clock.now();

    await this.unitOfWork.execute(async (transaction) => {
      const session = await transaction.sessions.findById(sessionId);

      if (session && !session.userId.equals(userId)) {
        throw new SessionOwnershipMismatchError();
      }

      if (session && !session.isRevoked) {
        session.revoke(now);

        await transaction.sessions.save(session);
      }

      await transaction.refreshTokens.revokeSession(
        sessionId.value,
        now,
      );
    });
  }
}
