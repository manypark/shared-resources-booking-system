/**
 * Represents a refresh token ready to be persisted.
 *
 * Only the cryptographic hash is stored.
 * The raw refresh token must never be persisted.
 */
export interface RefreshTokenRecord {
  readonly tokenHash: string;
  readonly familyId: string;
  readonly sessionId: string;
  readonly expiresAt: Date;
}

/**
 * Data required to atomically rotate a refresh token.
 */
export interface RotateRefreshTokenInput {
  readonly currentTokenHash: string;
  readonly replacement: RefreshTokenRecord;
  readonly rotatedAt: Date;
}

export type RotateRefreshTokenResult =
  | {
      readonly status: 'ROTATED';
    }
  | {
      readonly status: 'REUSE_DETECTED';
      readonly familyId: string;
      readonly sessionId: string;
    }
  | {
      readonly status: 'REJECTED';
    };

/**
 * Persistence contract for refresh token lifecycle management.
 */
export interface RefreshTokenStore {
  /**
   * Persists the initial refresh token of a token family.
   */
  save(token: RefreshTokenRecord): Promise<void>;

  /**
   * Atomically consumes the current token and stores its replacement.
   *
   * If an already-consumed token is presented again, the adapter
   * must revoke its entire token family before returning
   * REUSE_DETECTED.
   */
  rotate(input: RotateRefreshTokenInput): Promise<RotateRefreshTokenResult>;

  /**
   * Invalidates every refresh token associated with a session.
   */
  revokeSession(sessionId: string, revokedAt: Date): Promise<void>;
}
