import { ResourceId } from '../../../domain/value-objects/resource-id.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { ResourceRepository } from '../../../domain/repositories/resource.repository.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { ResourceManagementForbiddenError, ResourceNotFoundError } from '../../errors/resource-managment.errors.js';

export interface DeleteResourceInput {
  readonly resourceId: string;
  readonly actor: AuthenticatedActor;
}

export class DeleteResourceUseCase {
    
  constructor(
    private readonly resourceRepository: ResourceRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: DeleteResourceInput): Promise<void> {
    if (input.actor.role !== 'ADMIN') {
      throw new ResourceManagementForbiddenError();
    }

    const resourceId = ResourceId.create(input.resourceId);

    const resource = await this.resourceRepository.findById(resourceId);

    if (!resource) {
      throw new ResourceNotFoundError();
    }

    resource.softDelete(this.clock.now());

    await this.resourceRepository.save(resource);
  }
}
