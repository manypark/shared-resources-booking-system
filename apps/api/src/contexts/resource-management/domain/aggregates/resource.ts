import { ResourceId } from '../value-objects/resource-id.js';
import { ResourceLocation } from '../value-objects/resource-location.js';
import { ResourceName } from '../value-objects/resource-name.js';
import { ResourceStatus } from '../value-objects/resource-status.js';

export interface CreateResourceProps {
  id: ResourceId;
  name: ResourceName;
  categoryId: string;
  location?: ResourceLocation | null;
  createdAt: Date;
}

export interface UpdateResourceDetailsProps {
  name: ResourceName;
  categoryId: string;
  location?: ResourceLocation | null;
  updatedAt: Date;
}

export const RESOURCE_ERROR_CODES = {
  INVALID_CATEGORY_ID: 'INVALID_CATEGORY_ID',
  INVALID_CREATED_AT: 'INVALID_CREATED_AT',
  INVALID_OPERATION_TIME: 'INVALID_OPERATION_TIME',
  OPERATION_TIME_BEFORE_LAST_UPDATE: 'OPERATION_TIME_BEFORE_LAST_UPDATE',
  RESOURCE_ALREADY_ACTIVE: 'RESOURCE_ALREADY_ACTIVE',
  RESOURCE_ALREADY_INACTIVE: 'RESOURCE_ALREADY_INACTIVE',
  RESOURCE_ALREADY_DELETED: 'RESOURCE_ALREADY_DELETED',
  RESOURCE_DELETED: 'RESOURCE_DELETED',
} as const;

export type ResourceErrorCode =
  (typeof RESOURCE_ERROR_CODES)[keyof typeof RESOURCE_ERROR_CODES];

export class ResourceDomainError extends Error {
  constructor(
    readonly code: ResourceErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ResourceDomainError';
  }
}

export class Resource {
  private statusValue: ResourceStatus;
  private nameValue: ResourceName;
  private categoryIdValue: string;
  private locationValue: ResourceLocation | null;
  private updatedAtMilliseconds: number;
  private deletedAtMilliseconds: number | null;

  private constructor(
    private readonly id: ResourceId,
    name: ResourceName,
    categoryId: string,
    location: ResourceLocation | null,
    private readonly createdAtMilliseconds: number,
  ) {
    this.nameValue = name;
    this.categoryIdValue = categoryId;
    this.locationValue = location;
    this.statusValue = ResourceStatus.active();
    this.updatedAtMilliseconds = createdAtMilliseconds;
    this.deletedAtMilliseconds = null;
  }

  static create(props: CreateResourceProps): Resource {
    const categoryId = props.categoryId.trim();

    if (!categoryId) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.INVALID_CATEGORY_ID,
        'Resource category ID cannot be empty.',
      );
    }

    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.INVALID_CREATED_AT,
        'Resource creation date must be valid.',
      );
    }

    return new Resource(
      props.id,
      props.name,
      categoryId,
      props.location ?? null,
      createdAtMilliseconds,
    );
  }

  updateDetails(props: UpdateResourceDetailsProps): void {
    this.ensureNotDeleted();

    const categoryId = props.categoryId.trim();

    if (!categoryId) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.INVALID_CATEGORY_ID,
        'Resource category ID cannot be empty.',
      );
    }

    const updatedAtMilliseconds = this.validateOperationTime(props.updatedAt);

    this.nameValue = props.name;
    this.categoryIdValue = categoryId;
    this.locationValue = props.location ?? null;
    this.updatedAtMilliseconds = updatedAtMilliseconds;
  }

  activate(at: Date): void {
    this.ensureNotDeleted();

    if (this.statusValue.isActive()) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.RESOURCE_ALREADY_ACTIVE,
        'Resource is already active.',
      );
    }

    const operationTime = this.validateOperationTime(at);

    this.statusValue = ResourceStatus.active();
    this.updatedAtMilliseconds = operationTime;
  }

  deactivate(at: Date): void {
    this.ensureNotDeleted();

    if (this.statusValue.isInactive()) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.RESOURCE_ALREADY_INACTIVE,
        'Resource is already inactive.',
      );
    }

    const operationTime = this.validateOperationTime(at);

    this.statusValue = ResourceStatus.inactive();
    this.updatedAtMilliseconds = operationTime;
  }

  softDelete(at: Date): void {
    this.ensureNotDeleted();

    const operationTime = this.validateOperationTime(at);

    this.statusValue = ResourceStatus.deleted();
    this.updatedAtMilliseconds = operationTime;
    this.deletedAtMilliseconds = operationTime;
  }

  private ensureNotDeleted(): void {
    if (this.statusValue.isDeleted()) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.RESOURCE_ALREADY_DELETED,
        'Deleted resources cannot be modified.',
      );
    }
  }

  private validateOperationTime(at: Date): number {
    const timestamp = at.getTime();

    if (!Number.isFinite(timestamp)) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.INVALID_OPERATION_TIME,
        'Resource operation date must be valid.',
      );
    }

    if (
      timestamp < this.createdAtMilliseconds ||
      timestamp < this.updatedAtMilliseconds
    ) {
      throw new ResourceDomainError(
        RESOURCE_ERROR_CODES.OPERATION_TIME_BEFORE_LAST_UPDATE,
        'Resource operation date cannot precede its last update.',
      );
    }

    return timestamp;
  }

  get resourceId(): ResourceId {
    return this.id;
  }

  get name(): ResourceName {
    return this.nameValue;
  }

  get categoryId(): string {
    return this.categoryIdValue;
  }

  get location(): ResourceLocation | null {
    return this.locationValue;
  }

  get status(): ResourceStatus {
    return this.statusValue;
  }

  get createdAt(): Date {
    return new Date(this.createdAtMilliseconds);
  }

  get updatedAt(): Date {
    return new Date(this.updatedAtMilliseconds);
  }

  get deletedAt(): Date | null {
    return this.deletedAtMilliseconds === null
      ? null
      : new Date(this.deletedAtMilliseconds);
  }
}
