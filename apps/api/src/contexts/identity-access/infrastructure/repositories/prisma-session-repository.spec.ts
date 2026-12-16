
import { describe, expect, it, vi } from 'vitest';

import { Session } from '../../domain/aggregates/session/session.js';
import { SessionId } from '../../domain/value-objects/session/session-id.js';
import { UserId } from '../../domain/value-objects/user/user-id.js';
import { PrismaSessionRepository } from './prisma-session-repository.js';
import type { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

function createHarness() {
  const record = {
    id: '11111111-1111-4111-8111-111111111111',
    userId: '22222222-2222-4222-8222-222222222222',
    createdAt: new Date('2026-12-16T08:00:00.000Z'),
    lastActivityAt: new Date('2026-12-16T08:10:00.000Z'),
    absoluteExpiresAt: new Date('2026-12-16T16:00:00.000Z'),
    revokedAt: null as Date | null,
  };

  const prisma = {
    session: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  };

  const repository = new PrismaSessionRepository(
    prisma as unknown as PrismaService,
  );

  return { repository, prisma, record };
}

function createSession() {
  return Session.create({
    id: SessionId.create('11111111-1111-4111-8111-111111111111'),
    userId: UserId.create('22222222-2222-4222-8222-222222222222'),
    createdAt: new Date('2026-12-16T08:00:00.000Z'),
  });
}

describe('PrismaSessionRepository', () => {
  it('should find a session by id and restore the aggregate', async () => {
    const { repository, prisma, record } = createHarness();

    prisma.session.findUnique.mockResolvedValue(record);

    const result = await repository.findById(
      SessionId.create(record.id),
    );

    expect(prisma.session.findUnique).toHaveBeenCalledWith({
      where: { id: record.id },
    });

    expect(result).toBeInstanceOf(Session);
    expect(result?.sessionId.value).toBe(record.id);
    expect(result?.userId.value).toBe(record.userId);
    expect(result?.createdAt).toEqual(record.createdAt);
    expect(result?.lastActivityAt).toEqual(record.lastActivityAt);
    expect(result?.absoluteExpiresAt).toEqual(record.absoluteExpiresAt);
    expect(result?.revokedAt).toBeNull();
  });

  it('should return null when the session does not exist', async () => {
    const { repository, prisma } = createHarness();

    prisma.session.findUnique.mockResolvedValue(null);

    const result = await repository.findById(
      SessionId.create('11111111-1111-4111-8111-111111111111'),
    );

    expect(result).toBeNull();
  });

  it('should restore a revoked session', async () => {
    const { repository, prisma, record } = createHarness();
    const revokedAt = new Date('2026-12-16T08:15:00.000Z');

    prisma.session.findUnique.mockResolvedValue({
      ...record,
      lastActivityAt: new Date('2026-12-16T08:10:00.000Z'),
      revokedAt,
    });

    const result = await repository.findById(
      SessionId.create(record.id),
    );

    expect(result?.isRevoked).toBe(true);
    expect(result?.revokedAt).toEqual(revokedAt);
  });

  it('should create a session when it does not exist', async () => {
    const { repository, prisma } = createHarness();
    const session = createSession();

    prisma.session.upsert.mockResolvedValue({});

    await repository.save(session);

    expect(prisma.session.upsert).toHaveBeenCalledWith({
      where: { id: session.sessionId.value },
      create: {
        id: session.sessionId.value,
        userId: session.userId.value,
        createdAt: session.createdAt,
        lastActivityAt: session.lastActivityAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
        revokedAt: null,
      },
      update: {
        lastActivityAt: session.lastActivityAt,
        revokedAt: null,
      },
    });
  });

  it('should update last activity without changing immutable fields', async () => {
    const { repository, prisma } = createHarness();
    const session = createSession();

    session.recordActivity(new Date('2026-12-16T08:10:00.000Z'));

    prisma.session.upsert.mockResolvedValue({});

    await repository.save(session);

    const [upsertArgs] = prisma.session.upsert.mock.calls[0];

    expect(upsertArgs.update).toEqual({
      lastActivityAt: new Date('2026-12-16T08:10:00.000Z'),
      revokedAt: null,
    });

    expect(upsertArgs.update).not.toHaveProperty('userId');
    expect(upsertArgs.update).not.toHaveProperty('createdAt');
    expect(upsertArgs.update).not.toHaveProperty('absoluteExpiresAt');
  });

  it('should persist session revocation', async () => {
    const { repository, prisma } = createHarness();
    const session = createSession();
    const revokedAt = new Date('2026-12-16T08:15:00.000Z');

    session.recordActivity(new Date('2026-12-16T08:10:00.000Z'));
    session.revoke(revokedAt);

    prisma.session.upsert.mockResolvedValue({});

    await repository.save(session);

    const [upsertArgs] = prisma.session.upsert.mock.calls[0];

    expect(upsertArgs.update).toEqual({
      lastActivityAt: new Date('2026-12-16T08:10:00.000Z'),
      revokedAt,
    });
  });
});
