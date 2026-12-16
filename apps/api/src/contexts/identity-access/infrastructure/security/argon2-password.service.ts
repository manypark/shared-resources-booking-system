import { Injectable } from '@nestjs/common';

import * as argon2 from 'argon2';

import type { PasswordHasher } from '../../application/contracts/password-hasher.js';
import type { PasswordVerifier } from '../../application/contracts/password-verifier.js';

@Injectable()
export class Argon2PasswordService implements PasswordHasher, PasswordVerifier {
  async hash(plainText: string): Promise<string> {
    return argon2.hash(plainText, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  async verify(
    plainText: string,
    passwordHash: string,
  ): Promise<boolean> {
    try {
      return await argon2.verify(passwordHash, plainText);
    } catch {
      return false;
    }
  }
}
