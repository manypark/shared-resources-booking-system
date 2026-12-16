import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../shared/infrastructure/database/prisma.service.js';

import { User } from '../../domain/aggregates/user/user.js';
import { Email } from '../../domain/value-objects/user/email.js';
import { UserId } from '../../domain/value-objects/user/user-id.js';
import { UserMapper } from '../persistence/mappers/user-mapper.js';
import { UserRepository } from '../../domain/repositories/user.repository.js';

@Injectable()
export class PrismaUserRepository implements UserRepository {

  private readonly userMapper = new UserMapper();

  constructor(
    private readonly prisma : PrismaService,
) {}

  async existsByEmail(email: Email): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: {
        email: email.value,
      },
      select: {
        id: true,
      },
    });

    return user !== null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: {
        email: email.value,
      },
    });

    if (!record) {
      return null;
    }

    return this.userMapper.toDomain(record);
  }

  async findById(id: UserId): Promise<User | null> {
    const record = await this.prisma.user.findUnique({
      where: {
        id: id.value,
      },
    });

    if (!record) {
      return null;
    }

    return this.userMapper.toDomain(record);
  }

  async save(user: User): Promise<void> {
    await this.prisma.user.upsert({
      where: {
        id: user.userId.value,
      },
      create: {
        id: user.userId.value,
        email: user.email.value,
        passwordHash: user.passwordHash.value,
        firstNames: user.profile.firstNames,
        lastNames: user.profile.lastNames,
        address: user.profile.address,
        phone: user.profile.phone,
        departmentId: user.profile.departmentId,
        role: user.role.value,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      update: {
        email: user.email.value,
        passwordHash: user.passwordHash.value,
        firstNames: user.profile.firstNames,
        lastNames: user.profile.lastNames,
        address: user.profile.address,
        phone: user.profile.phone,
        departmentId: user.profile.departmentId,
        updatedAt: user.updatedAt,
      },
    });
  }
}