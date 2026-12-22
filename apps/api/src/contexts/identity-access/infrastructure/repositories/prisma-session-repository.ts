import { Inject, Injectable } from '@nestjs/common';

import { Prisma } from '../../../../shared/infrastructure/database/generated/prisma/client.js';

import { SessionMapper } from '../persistence/mappers/session-mapper.js';
import type { Session } from '../../domain/aggregates/session/session.js';
import { SessionRepository } from '../../domain/repositories/session.repository.js';
import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

@Injectable()
export class PrismaSessionRepository implements SessionRepository {
    
  private readonly sessionMapper = new SessionMapper();

  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService | Prisma.TransactionClient,
  ) {}

  async findById(id: Session['sessionId']): Promise<Session | null> {
    
    const record = await this.prisma.session.findUnique({
      where: { id: id.value },
    });

    return record ? this.sessionMapper.toDomain(record) : null;
  }

  async save(session: Session): Promise<void> {
    
    await this.prisma.session.upsert({
      where: {
        id: session.sessionId.value,
      },
      create: {
        id: session.sessionId.value,
        userId: session.userId.value,
        createdAt: session.createdAt,
        lastActivityAt: session.lastActivityAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
        revokedAt: session.revokedAt,
      },
      update: {
        lastActivityAt: session.lastActivityAt,
        revokedAt: session.revokedAt,
      },
    });
  }
}
