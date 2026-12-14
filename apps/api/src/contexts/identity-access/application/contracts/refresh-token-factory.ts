export interface GeneratedRefreshToken {
  readonly value: string;
  readonly tokenHash: string;
}

export interface RefreshTokenFactory {
  generate(): Promise<GeneratedRefreshToken>;
}