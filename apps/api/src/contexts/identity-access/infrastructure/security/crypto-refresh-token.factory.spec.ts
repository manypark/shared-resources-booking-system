import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RefreshTokenHasher } from '../../application/contracts/refresh-token-hasher.js';

import { CryptoRefreshTokenFactory } from './crypto-refresh-token.factory.js';

describe('CryptoRefreshTokenFactory', () => {
  let refreshTokenHasher: {
    hash: ReturnType<typeof vi.fn>;
  };

  let factory: CryptoRefreshTokenFactory;

  beforeEach(() => {
    vi.resetAllMocks();

    refreshTokenHasher = {
      hash: vi.fn().mockResolvedValue('hashed-refresh-token'),
    };

    factory = new CryptoRefreshTokenFactory(
      refreshTokenHasher as unknown as RefreshTokenHasher,
    );
  });

  it('should generate a secure random refresh token', async () => {
    const result = await factory.generate();

    expect(result.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.value).not.toBe('hashed-refresh-token');
  });

  it('should hash the generated refresh token', async () => {
    const result = await factory.generate();

    expect(refreshTokenHasher.hash).toHaveBeenCalledOnce();
    expect(refreshTokenHasher.hash).toHaveBeenCalledWith(result.value);

    expect(result.tokenHash).toBe('hashed-refresh-token');
  });

  it('should generate different tokens on every invocation', async () => {
    const first = await factory.generate();
    const second = await factory.generate();

    expect(first.value).not.toBe(second.value);
    expect(refreshTokenHasher.hash).toHaveBeenCalledTimes(2);
  });

  it('should propagate hashing errors', async () => {
    const error = new Error('Hashing failed');

    refreshTokenHasher.hash.mockRejectedValue(error);

    await expect(factory.generate()).rejects.toBe(error);
  });
});
