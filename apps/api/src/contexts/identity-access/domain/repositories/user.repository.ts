import type { User } from '../aggregates/user/user.js';
import type { Email } from '../value-objects/user/email.js';

export interface UserRepository {
  existsByEmail(email: Email): Promise<boolean>;
  findByEmail(email: Email): Promise<User | null>;
  save(user: User): Promise<void>;
}
