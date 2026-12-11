import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { ResourceId } from '../../../domain/value-objects/resource-id.js';
import { ResourceRepository } from '../../../domain/repositories/resource.repository.js';
import { ResourceManagementForbiddenError, ResourceNotFoundError } from '../../errors/resource-managment.errors.js';

export interface ActivateResourceInput {
  readonly resourceId: string;
  readonly actor: AuthenticatedActor;
}

export class ActivateResourceUseCase {
  constructor(
    private readonly resourceRepository: ResourceRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: ActivateResourceInput): Promise<void> {
    if (input.actor.role !== 'ADMIN') {
      throw new ResourceManagementForbiddenError();
    }

    const resourceId = ResourceId.create(input.resourceId);

    const resource = await this.resourceRepository.findById(resourceId);

    if (!resource) {
      throw new ResourceNotFoundError();
    }

    resource.activate(this.clock.now());

    await this.resourceRepository.save(resource);
  }
}
