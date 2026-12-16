import { Inject, Injectable } from '@nestjs/common';

import { randomBytes } from 'node:crypto';

import type { RefreshTokenFactory } from '../../application/contracts/refresh-token-factory.js';
import type { RefreshTokenHasher } from '../../application/contracts/refresh-token-hasher.js';

import { REFRESH_TOKEN_HASHER } from '../../application/contracts/identity-access.tokens.js';

@Injectable()
export class CryptoRefreshTokenFactory implements RefreshTokenFactory {
  constructor(
    @Inject(REFRESH_TOKEN_HASHER)
    private readonly refreshTokenHasher: RefreshTokenHasher,
  ) {}

  async generate(): Promise<{
    readonly value: string;
    readonly tokenHash: string;
  }> {
    const value = randomBytes(32).toString('base64url');
    const tokenHash = await this.refreshTokenHasher.hash(value);

    return {
      value,
      tokenHash,
    };
  }
}
