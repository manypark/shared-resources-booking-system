export interface AccessTokenClaims {
  readonly userId: string;
  readonly sessionId: string;
  readonly role: 'USER' | 'ADMIN';
}

export interface AccessTokenIssuer {
  /**
   * Generates a signed access JWT with a 10-minute expiration.
   */
  issue(claims: AccessTokenClaims): Promise<string>;
}