import { Session } from '../../../domain/aggregates/session/session.js';
import { SessionId } from '../../../domain/value-objects/session/session-id.js';
import { UserId } from '../../../domain/value-objects/user/user-id.js';

export interface SessionPersistenceRecord {
  id: string;
  userId: string;
  createdAt: Date;
  lastActivityAt: Date;
  absoluteExpiresAt: Date;
  revokedAt: Date | null;
}

export class SessionMapper {
  toDomain(record: SessionPersistenceRecord): Session {
    return Session.restore({
      id: SessionId.create(record.id),
      userId: UserId.create(record.userId),
      createdAt: record.createdAt,
      lastActivityAt: record.lastActivityAt,
      absoluteExpiresAt: record.absoluteExpiresAt,
      revokedAt: record.revokedAt,
    });
  }
}
