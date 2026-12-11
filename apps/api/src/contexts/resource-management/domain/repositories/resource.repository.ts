import type { Resource } from '../aggregates/resource.js';
import type { ResourceId } from '../value-objects/resource-id.js';

export interface ResourceRepository {
  findById(id: ResourceId): Promise<Resource | null>;
  save(resource: Resource): Promise<void>;
}