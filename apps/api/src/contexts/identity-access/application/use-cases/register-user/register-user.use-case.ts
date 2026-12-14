import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';
import { User } from '../../../domain/aggregates/user/user.js';
import { UserRepository } from '../../../domain/repositories/user.repository.js';
import { Email } from '../../../domain/value-objects/user/email.js';
import { PasswordHash } from '../../../domain/value-objects/user/password-hash.js';
import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { UserProfile } from '../../../domain/value-objects/user/user-profile.js';
import { PasswordHasher } from '../../contracts/password-hasher.js';
import { DepartmentReader } from '../../contracts/department-reader.js';
import {
  DepartmentNotFoundError,
  EmailAlreadyRegisteredError,
  InvalidRegistrationPasswordError,
} from '../../errors/identity-access.errors.js';

export interface RegisterUserInput {
  readonly email: string;
  readonly password: string;
  readonly firstNames: string;
  readonly lastNames: string;
  readonly address: string;
  readonly phone: string;
  readonly departmentId: string;
}

export interface RegisterUserOutput {
  readonly userId: string;
}

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly departmentReader: DepartmentReader,
    private readonly passwordHasher: PasswordHasher,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
  ) {}

  async execute(
    input: RegisterUserInput,
  ): Promise<RegisterUserOutput> {
    if (input.password.length === 0) {
      throw new InvalidRegistrationPasswordError();
    }

    const email = Email.create(input.email);

    const emailAlreadyExists =
      await this.userRepository.existsByEmail(email);

    if (emailAlreadyExists) {
      throw new EmailAlreadyRegisteredError();
    }

    const departmentExists =
      await this.departmentReader.existsById(input.departmentId.trim());

    if (!departmentExists) {
      throw new DepartmentNotFoundError();
    }

    const profile = UserProfile.create({
      firstNames: input.firstNames,
      lastNames: input.lastNames,
      address: input.address,
      phone: input.phone,
      departmentId: input.departmentId,
    });

    const passwordHash = PasswordHash.create(
      await this.passwordHasher.hash(input.password),
    );

    const user = User.register({
      id: UserId.create(this.idGenerator.generate()),
      email,
      passwordHash,
      profile,
      createdAt: this.clock.now(),
    });

    await this.userRepository.save(user);

    return {
      userId: user.userId.value,
    };
  }
}
