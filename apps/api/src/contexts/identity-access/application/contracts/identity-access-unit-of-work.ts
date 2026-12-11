import { RefreshTokenStore } from './refresh-token-store.js';
import { SessionRepository } from '../../domain/repositories/session.repository.js';

export interface IdentityAccessTransaction {
  readonly sessions: SessionRepository;
  readonly refreshTokens: RefreshTokenStore;
}

export interface IdentityAccessUnitOfWork {
  execute<T>(
    operation: (transaction: IdentityAccessTransaction) => Promise<T>,
  ): Promise<T>;
}