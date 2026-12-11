import { UserId } from '../../../domain/value-objects/user/user-id.js';
import { DepartmentReader } from '../../contracts/department-reader.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { UserProfile } from '../../../domain/value-objects/user/user-profile.js';
import { UserRepository } from '../../../domain/repositories/user.repository.js';
import { DepartmentNotFoundError, UserNotFoundError } from '../../errors/identity-access.errors.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';

export interface UpdateOwnProfileInput {
  readonly firstNames: string;
  readonly lastNames: string;
  readonly address: string;
  readonly phone: string;
  readonly departmentId: string;
  readonly actor: AuthenticatedActor;
}

export class UpdateOwnProfileUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly departmentReader: DepartmentReader,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateOwnProfileInput): Promise<void> {
    const profile = UserProfile.create({
      firstNames: input.firstNames,
      lastNames: input.lastNames,
      address: input.address,
      phone: input.phone,
      departmentId: input.departmentId,
    });

    const userId = UserId.create(input.actor.userId);

    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new UserNotFoundError();
    }

    const departmentExists = await this.departmentReader.existsById(profile.departmentId);

    if (!departmentExists) {
      throw new DepartmentNotFoundError();
    }

    user.updateProfile(profile, this.clock.now());

    await this.userRepository.save(user);
  }
}
