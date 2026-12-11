import type { Session } from '../aggregates/session/session.js';
import { SessionId } from '../value-objects/session/session-id.js';

export interface SessionRepository {
  save(session: Session): Promise<void>;
  findById(id: SessionId): Promise<Session | null>;
}