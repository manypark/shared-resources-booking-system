import { Inject, Injectable } from '@nestjs/common';

import { Prisma } from '../../../../shared/infrastructure/database/generated/prisma/client.js';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';
import {
  RefreshTokenRecord,
  RefreshTokenStore,
  RotateRefreshTokenInput,
  RotateRefreshTokenResult,
  StoredRefreshToken,
} from '../../application/contracts/refresh-token-store.js';

@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService | Prisma.TransactionClient,
  ) {}

  async save(token: RefreshTokenRecord): Promise<void> {
    await this.prisma.refreshTokenFamily.create({
      data: {
        id: token.familyId,
        sessionId: token.sessionId,
      },
    });

    await this.prisma.refreshToken.create({
      data: {
        familyId: token.familyId,
        tokenHash: token.tokenHash,
        expiresAt: token.expiresAt,
      },
    });
  }

  async findByHash(
    tokenHash: string,
  ): Promise<StoredRefreshToken | null> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        family: {
          select: {
            id: true,
            sessionId: true,
            revokedAt: true,
          },
        },
      },
    });

    if (!record) {
      return null;
    }

    let status: StoredRefreshToken['status'] = 'ACTIVE';

    if (record.family.revokedAt !== null) {
      status = 'REVOKED';
    } else if (record.rotatedAt !== null) {
      status = 'ROTATED';
    }

    return {
      tokenHash: record.tokenHash,
      familyId: record.family.id,
      sessionId: record.family.sessionId,
      expiresAt: record.expiresAt,
      status,
    };
  }

  async rotate(
    input: RotateRefreshTokenInput,
  ): Promise<RotateRefreshTokenResult> {
    const current = await this.prisma.refreshToken.findUnique({
      where: {
        tokenHash: input.currentTokenHash,
      },
      include: {
        family: {
          select: {
            id: true,
            sessionId: true,
            revokedAt: true,
          },
        },
      },
    });

    if (!current || current.family.revokedAt !== null) {
      return { status: 'REJECTED' };
    }

    if (input.rotatedAt >= current.expiresAt) {
      return { status: 'REJECTED' };
    }

    if (current.rotatedAt !== null) {
      await this.revokeFamily(current.family.id, input.rotatedAt);

      return {
        status: 'REUSE_DETECTED',
        familyId: current.family.id,
        sessionId: current.family.sessionId,
      };
    }

    const replacementBelongsToCurrentFamily =
      input.replacement.familyId === current.family.id &&
      input.replacement.sessionId === current.family.sessionId;

    if (
      !replacementBelongsToCurrentFamily ||
      input.replacement.expiresAt <= input.rotatedAt
    ) {
      return { status: 'REJECTED' };
    }

    const updateResult = await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: input.currentTokenHash,
        rotatedAt: null,
      },
      data: {
        rotatedAt: input.rotatedAt,
      },
    });

    if (updateResult.count !== 1) {
      const latest = await this.prisma.refreshToken.findUnique({
        where: {
          tokenHash: input.currentTokenHash,
        },
        include: {
          family: {
            select: {
              id: true,
              sessionId: true,
              revokedAt: true,
            },
          },
        },
      });

      if (
        !latest ||
        latest.family.revokedAt !== null ||
        latest.rotatedAt === null
      ) {
        return { status: 'REJECTED' };
      }

      await this.revokeFamily(latest.family.id, input.rotatedAt);

      return {
        status: 'REUSE_DETECTED',
        familyId: latest.family.id,
        sessionId: latest.family.sessionId,
      };
    }

    await this.prisma.refreshToken.create({
      data: {
        familyId: input.replacement.familyId,
        tokenHash: input.replacement.tokenHash,
        expiresAt: input.replacement.expiresAt,
      },
    });

    return { status: 'ROTATED' };
  }

  async revokeSession(
    sessionId: string,
    revokedAt: Date,
  ): Promise<void> {
    await this.prisma.refreshTokenFamily.updateMany({
      where: {
        sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt,
      },
    });
  }

  private async revokeFamily(
    familyId: string,
    revokedAt: Date,
  ): Promise<void> {
    await this.prisma.refreshTokenFamily.updateMany({
      where: {
        id: familyId,
        revokedAt: null,
      },
      data: {
        revokedAt,
      },
    });
  }
}
