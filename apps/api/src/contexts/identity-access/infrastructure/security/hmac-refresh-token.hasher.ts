import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { createHmac } from 'node:crypto';

import type { RefreshTokenHasher } from '../../application/contracts/refresh-token-hasher.js';

@Injectable()
export class HmacRefreshTokenHasher implements RefreshTokenHasher {
  private readonly secret: string;

  constructor(configService: ConfigService) {
    this.secret = configService.getOrThrow<string>( 'REFRESH_TOKEN_HASH_SECRET' );

    if (Buffer.byteLength(this.secret, 'utf8') < 32) {
      throw new Error(
        'REFRESH_TOKEN_HASH_SECRET must contain at least 32 bytes.',
      );
    }
  }

  async hash(refreshToken: string): Promise<string> {
    return createHmac('sha256', this.secret)
      .update(refreshToken, 'utf8')
      .digest('base64url');
  }
}
