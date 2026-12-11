import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';

import { Resource } from '../../../domain/aggregates/resource.js';
import { ResourceRepository } from '../../../domain/repositories/resource.repository.js';
import { ResourceId } from '../../../domain/value-objects/resource-id.js';
import { ResourceLocation } from '../../../domain/value-objects/resource-location.js';
import { ResourceName } from '../../../domain/value-objects/resource-name.js';

import { ResourceCategoryReader } from '../../contracts/resource-category-reader.js';
import { ResourceManagementForbiddenError, ResourceCategoryNotFoundError, ResourceLocationNotSupportedError } from '../../errors/resource-managment.errors.js';

export interface CreateResourceInput {
  readonly name: string;
  readonly categoryId: string;
  readonly location?: string | null;
  readonly actor: AuthenticatedActor;
}

export interface CreateResourceOutput {
  readonly resourceId: string;
}

export class CreateResourceUseCase {
  constructor(
    private readonly resourceRepository: ResourceRepository,
    private readonly categoryReader: ResourceCategoryReader,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
  ) {}

  async execute(
    input: CreateResourceInput,
  ): Promise<CreateResourceOutput> {
    if (input.actor.role !== 'ADMIN') {
      throw new ResourceManagementForbiddenError();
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

    const resource = Resource.create({
      id: ResourceId.create(this.idGenerator.generate()),
      name: ResourceName.create(input.name),
      categoryId: category.categoryId,
      location: normalizedLocation
        ? ResourceLocation.create(normalizedLocation)
        : null,
      createdAt: this.clock.now(),
    });

    await this.resourceRepository.save(resource);

    return {
      resourceId: resource.resourceId.value,
    };
  }
}
