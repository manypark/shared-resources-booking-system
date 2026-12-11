import type { Session } from '../aggregates/session/session.js';

export interface SessionRepository {
  save(session: Session): Promise<void>;
}