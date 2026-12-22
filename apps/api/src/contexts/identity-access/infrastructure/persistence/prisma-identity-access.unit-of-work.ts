import { Injectable } from '@nestjs/common';

import { Prisma } from '../../../../shared/infrastructure/database/generated/prisma/client.js';

import { PrismaRefreshTokenStore } from './prisma-refresh-token.store.js';
import { PrismaSessionRepository } from '../repositories/prisma-session-repository.js';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';
import { IdentityAccessTransaction, IdentityAccessUnitOfWork } from '../../application/contracts/identity-access-unit-of-work.js';

@Injectable()
export class PrismaIdentityAccessUnitOfWork implements IdentityAccessUnitOfWork {

  constructor(private readonly prisma: PrismaService) {}

  async execute<T>(
    operation: (transaction: IdentityAccessTransaction) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(
      async (client) => {
        const transaction: IdentityAccessTransaction = {
          sessions: new PrismaSessionRepository(client),
          refreshTokens: new PrismaRefreshTokenStore(client),
        };

        return operation(transaction);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }
}
