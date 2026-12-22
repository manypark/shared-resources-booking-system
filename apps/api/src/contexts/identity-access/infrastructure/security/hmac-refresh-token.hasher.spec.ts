import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';

import { HmacRefreshTokenHasher } from './hmac-refresh-token.hasher.js';

describe('HmacRefreshTokenHasher', () => {
  const secret = 'a'.repeat(32);

  let configService: {
    getOrThrow: ReturnType<typeof vi.fn>;
  };

  let hasher: HmacRefreshTokenHasher;

  beforeEach(() => {
    vi.clearAllMocks();

    configService = {
      getOrThrow: vi.fn().mockReturnValue(secret),
    };

    hasher = new HmacRefreshTokenHasher(
      configService as unknown as ConfigService,
    );
  });

  it('should generate a valid HMAC-SHA-256 hash', async () => {
    const result = await hasher.hash('refresh-token-value');

    expect(result).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('should generate the same hash for the same token', async () => {
    const token = 'refresh-token-value';

    const firstHash = await hasher.hash(token);
    const secondHash = await hasher.hash(token);

    expect(firstHash).toBe(secondHash);
  });

  it('should generate different hashes for different tokens', async () => {
    const firstHash = await hasher.hash('first-token');
    const secondHash = await hasher.hash('second-token');

    expect(firstHash).not.toBe(secondHash);
  });

  it('should reject a secret shorter than 32 bytes', () => {
    configService.getOrThrow.mockReturnValue('short-secret');

    expect(
      () =>
        new HmacRefreshTokenHasher(
          configService as unknown as ConfigService,
        ),
    ).toThrow(
      'REFRESH_TOKEN_HASH_SECRET must contain at least 32 bytes.',
    );
  });
});
