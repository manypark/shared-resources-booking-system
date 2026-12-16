import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../shared/infrastructure/database/database.module.js';
import { Argon2PasswordService } from './infrastructure/security/argon2-password.service.js';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user-repository.js';
import { PrismaSessionRepository } from './infrastructure/repositories/prisma-session-repository.js';
import { PASSWORD_HASHER, PASSWORD_VERIFIER } from './application/contracts/identity-access.tokens.js';

@Module({
  imports   : [DatabaseModule],
  providers : [
    PrismaUserRepository,
    PrismaSessionRepository,
    Argon2PasswordService,
    {
      provide: PASSWORD_HASHER,
      useExisting: Argon2PasswordService,
    },
    {
      provide: PASSWORD_VERIFIER,
      useExisting: Argon2PasswordService,
    },
  ],
  exports: [
    PrismaSessionRepository,
    PASSWORD_HASHER,
    PASSWORD_VERIFIER,
  ],
})
export class IdentityAccessModule {}
