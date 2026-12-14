import { User } from '../aggregates/user/user.js';
import { Email } from '../value-objects/user/email.js';
import { UserId } from '../value-objects/user/user-id.js';

export interface UserRepository {
  existsByEmail(email: Email): Promise<boolean>;
  findByEmail(email: Email): Promise<User | null>;
  findById(id: UserId): Promise<User | null>;
  save(user: User): Promise<void>;
}
