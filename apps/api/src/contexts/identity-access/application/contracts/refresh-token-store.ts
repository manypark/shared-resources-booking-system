export interface RefreshTokenRecord {
  readonly tokenHash: string;
  readonly familyId: string;
  readonly sessionId: string;
  readonly expiresAt: Date;
}

export type StoredRefreshTokenStatus =
  | 'ACTIVE'
  | 'ROTATED'
  | 'REVOKED';

export interface StoredRefreshToken extends RefreshTokenRecord {
  readonly status: StoredRefreshTokenStatus;
}

export interface RotateRefreshTokenInput {
  readonly currentTokenHash: string;
  readonly replacement: RefreshTokenRecord;
  readonly rotatedAt: Date;
}

export type RotateRefreshTokenResult =
  | { readonly status: 'ROTATED' }
  | {
      readonly status: 'REUSE_DETECTED';
      readonly familyId: string;
      readonly sessionId: string;
    }
  | { readonly status: 'REJECTED' };

export interface RefreshTokenStore {
  save(token: RefreshTokenRecord): Promise<void>;

  findByHash(tokenHash: string): Promise<StoredRefreshToken | null>;

  rotate(
    input: RotateRefreshTokenInput,
  ): Promise<RotateRefreshTokenResult>;

  revokeSession(sessionId: string, revokedAt: Date): Promise<void>;
}
