import { User } from '../../../domain/aggregates/user/user.js';
import { Email } from '../../../domain/value-objects/user/email.js';
import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { UserRole } from '../../../domain/value-objects/user/user-role.js';
import { UserProfile } from '../../../domain/value-objects/user/user-profile.js';
import { PasswordHash } from '../../../domain/value-objects/user/password-hash.js';

export interface UserPersistenceRecord {
  id: string;
  email: string;
  passwordHash: string;
  firstNames: string;
  lastNames: string;
  address: string;
  phone: string;
  departmentId: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

export class UserMapper {
  toDomain(record: UserPersistenceRecord): User {
    return User.restore({
      id: UserId.create(record.id),
      email: Email.create(record.email),
      passwordHash: PasswordHash.create(record.passwordHash),
      profile: UserProfile.create({
        firstNames: record.firstNames,
        lastNames: record.lastNames,
        address: record.address,
        phone: record.phone,
        departmentId: record.departmentId,
      }),
      role: UserRole.restore(record.role),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
