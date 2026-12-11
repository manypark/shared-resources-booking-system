import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';
import { UserRepository } from '../../../domain/repositories/user.repository.js';
import { Email } from '../../../domain/value-objects/user/email.js';
import { Session } from '../../../domain/aggregates/session/session.js';
import { PasswordVerifier } from '../../contracts/password-verifier.js';
import { AccessTokenIssuer } from '../../contracts/access-token-issuer.js';
import { RefreshTokenFactory } from '../../contracts/refresh-token-factory.js';
import { IdentityAccessUnitOfWork } from '../../contracts/identity-access-unit-of-work.js';
import { SessionId } from '../../../domain/value-objects/session/session-id.js';

export interface AuthenticateUserInput {
  readonly email: string;
  readonly password: string;
}

export interface AuthenticateUserOutput {
  readonly userId: string;
  readonly sessionId: string;
  readonly accessToken: string;
  readonly refreshToken: string;
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password.');
    this.name = 'InvalidCredentialsError';
  }
}

export class AuthenticateUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordVerifier: PasswordVerifier,
    private readonly accessTokenIssuer: AccessTokenIssuer,
    private readonly refreshTokenFactory: RefreshTokenFactory,
    private readonly unitOfWork: IdentityAccessUnitOfWork,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
  ) {}

  async execute(
    input: AuthenticateUserInput,
  ): Promise<AuthenticateUserOutput> {
    const email = Email.create(input.email);

    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new InvalidCredentialsError();
    }

    const passwordMatches = await this.passwordVerifier.verify(
      input.password,
      user.passwordHash.value,
    );

    if (!passwordMatches) {
      throw new InvalidCredentialsError();
    }

    const now = this.clock.now();

    const sessionId = SessionId.create(this.idGenerator.generate());

    const session = Session.create({
      id: sessionId,
      userId: user.userId,
      createdAt: now,
    });

    const familyId = this.idGenerator.generate();

    const refreshToken = await this.refreshTokenFactory.generate();

    const accessToken = await this.accessTokenIssuer.issue({
      userId: user.userId.value,
      sessionId: sessionId.value,
      role: user.role.value,
    });

    await this.unitOfWork.execute(async (transaction) => {
      await transaction.sessions.save(session);

      await transaction.refreshTokens.save({
        tokenHash: refreshToken.tokenHash,
        familyId,
        sessionId: sessionId.value,
        expiresAt: session.absoluteExpiresAt,
      });
    });

    return {
      userId: user.userId.value,
      sessionId: sessionId.value,
      accessToken,
      refreshToken: refreshToken.value,
    };
  }
}
