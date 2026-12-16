import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { DatabaseModule } from '../../shared/infrastructure/database/database.module.js';
import { SharedInfrastructureModule } from '../../shared/infrastructure/shared-infrastructure.module.js';

import { PrismaUserRepository } from './infrastructure/repositories/prisma-user-repository.js';
import { PrismaSessionRepository } from './infrastructure/repositories/prisma-session-repository.js';
import { PrismaDepartmentReader } from './infrastructure/readers/prisma-department-reader.js';

import { PrismaRefreshTokenStore } from './infrastructure/persistence/prisma-refresh-token.store.js';
import { PrismaIdentityAccessUnitOfWork } from './infrastructure/persistence/prisma-identity-access.unit-of-work.js';

import { Argon2PasswordService } from './infrastructure/security/argon2-password.service.js';
import { JwtAccessTokenIssuer } from './infrastructure/security/jwt-access-token-issuer.js';
import { HmacRefreshTokenHasher } from './infrastructure/security/hmac-refresh-token.hasher.js';
import { CryptoRefreshTokenFactory } from './infrastructure/security/crypto-refresh-token.factory.js';

import {
  USER_REPOSITORY,
  SESSION_REPOSITORY,
  DEPARTMENT_READER,
  REFRESH_TOKEN_STORE,
  IDENTITY_ACCESS_UNIT_OF_WORK,
  PASSWORD_HASHER,
  PASSWORD_VERIFIER,
  ACCESS_TOKEN_ISSUER,
  REFRESH_TOKEN_HASHER,
  REFRESH_TOKEN_FACTORY,
} from './application/contracts/identity-access.tokens.js';

@Module({
  imports: [
    DatabaseModule,
    SharedInfrastructureModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.getOrThrow<string>(
          'JWT_ACCESS_SECRET',
        );

        if (Buffer.byteLength(secret, 'utf8') < 32) {
          throw new Error(
            'JWT_ACCESS_SECRET must contain at least 32 bytes.',
          );
        }

        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn: '10m',
            issuer: configService.getOrThrow<string>('JWT_ISSUER'),
            audience: configService.getOrThrow<string>('JWT_AUDIENCE'),
          },
        };
      },
    }),
  ],
  providers: [
    PrismaUserRepository,
    PrismaSessionRepository,
    PrismaDepartmentReader,
    PrismaRefreshTokenStore,
    PrismaIdentityAccessUnitOfWork,

    {
      provide: USER_REPOSITORY,
      useExisting: PrismaUserRepository,
    },
    {
      provide: SESSION_REPOSITORY,
      useExisting: PrismaSessionRepository,
    },
    {
      provide: DEPARTMENT_READER,
      useExisting: PrismaDepartmentReader,
    },
    {
      provide: REFRESH_TOKEN_STORE,
      useExisting: PrismaRefreshTokenStore,
    },
    {
      provide: IDENTITY_ACCESS_UNIT_OF_WORK,
      useExisting: PrismaIdentityAccessUnitOfWork,
    },

    Argon2PasswordService,
    {
      provide: PASSWORD_HASHER,
      useExisting: Argon2PasswordService,
    },
    {
      provide: PASSWORD_VERIFIER,
      useExisting: Argon2PasswordService,
    },

    JwtAccessTokenIssuer,
    {
      provide: ACCESS_TOKEN_ISSUER,
      useExisting: JwtAccessTokenIssuer,
    },

    HmacRefreshTokenHasher,
    {
      provide: REFRESH_TOKEN_HASHER,
      useExisting: HmacRefreshTokenHasher,
    },

    CryptoRefreshTokenFactory,
    {
      provide: REFRESH_TOKEN_FACTORY,
      useExisting: CryptoRefreshTokenFactory,
    },
  ],
})
export class IdentityAccessModule {}