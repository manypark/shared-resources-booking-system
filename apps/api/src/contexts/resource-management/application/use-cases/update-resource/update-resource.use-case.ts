import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';

import { ResourceRepository } from '../../../domain/repositories/resource.repository.js';
import { ResourceId } from '../../../domain/value-objects/resource-id.js';
import { ResourceLocation } from '../../../domain/value-objects/resource-location.js';
import { ResourceName } from '../../../domain/value-objects/resource-name.js';

import { ResourceCategoryReader } from '../../contracts/resource-category-reader.js';
import { ResourceManagementForbiddenError, ResourceNotFoundError, ResourceCategoryNotFoundError, ResourceLocationNotSupportedError } from '../../errors/resource-managment.errors.js';

export interface UpdateResourceInput {
  readonly resourceId: string;
  readonly name: string;
  readonly categoryId: string;
  readonly location?: string | null;
  readonly actor: AuthenticatedActor;
}

export class UpdateResourceUseCase {
  constructor(
    private readonly resourceRepository: ResourceRepository,
    private readonly categoryReader: ResourceCategoryReader,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateResourceInput): Promise<void> {
    if (input.actor.role !== 'ADMIN') {
      throw new ResourceManagementForbiddenError();
    }

    const resourceId = ResourceId.create(input.resourceId);

    const resource = await this.resourceRepository.findById(resourceId);

    if (!resource) {
      throw new ResourceNotFoundError();
    }

    const categoryId = input.categoryId.trim();

    const category = await this.categoryReader.findById(categoryId);

    if (!category) {
      throw new ResourceCategoryNotFoundError();
    }

    const normalizedLocation = input.location?.trim() || null;

    if (normalizedLocation && !category.allowsLocation) {
      throw new ResourceLocationNotSupportedError();
    }

    resource.updateDetails({
      name: ResourceName.create(input.name),
      categoryId: category.categoryId,
      location: normalizedLocation
        ? ResourceLocation.create(normalizedLocation)
        : null,
      updatedAt: this.clock.now(),
    });

    await this.resourceRepository.save(resource);
  }
}
