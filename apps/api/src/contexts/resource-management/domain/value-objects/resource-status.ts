export const RESOURCE_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  DELETED: 'DELETED',
} as const;

export type ResourceStatusValue =
  (typeof RESOURCE_STATUS)[keyof typeof RESOURCE_STATUS];

export class InvalidResourceStatusError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidResourceStatusError';
  }
}

export class ResourceStatus {
  private constructor(private readonly status: ResourceStatusValue) {}

  static create(value: string): ResourceStatus {
    if (
      !Object.values(RESOURCE_STATUS).includes(value as ResourceStatusValue)
    ) {
      throw new InvalidResourceStatusError(`Invalid resource status: ${value}`);
    }

    return new ResourceStatus(value as ResourceStatusValue);
  }

  static active(): ResourceStatus {
    return new ResourceStatus(RESOURCE_STATUS.ACTIVE);
  }

  static inactive(): ResourceStatus {
    return new ResourceStatus(RESOURCE_STATUS.INACTIVE);
  }

  static deleted(): ResourceStatus {
    return new ResourceStatus(RESOURCE_STATUS.DELETED);
  }

  get value(): ResourceStatusValue {
    return this.status;
  }

  equals(other: ResourceStatus): boolean {
    return this.status === other.status;
  }

  isActive(): boolean {
    return this.status === RESOURCE_STATUS.ACTIVE;
  }

  isInactive(): boolean {
    return this.status === RESOURCE_STATUS.INACTIVE;
  }

  isDeleted(): boolean {
    return this.status === RESOURCE_STATUS.DELETED;
  }
}
