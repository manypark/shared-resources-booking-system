export interface RefreshTokenHasher {
  hash(refreshToken: string): Promise<string>;
}
