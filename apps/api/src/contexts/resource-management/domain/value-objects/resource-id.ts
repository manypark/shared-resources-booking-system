export class InvalidResourceIdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidResourceIdError';
  }
}

export class ResourceId {
  private constructor(private readonly id: string) {}

  static create(value: string): ResourceId {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidResourceIdError('Resource ID cannot be empty.');
    }

    return new ResourceId(normalized);
  }

  get value(): string {
    return this.id;
  }

  equals(other: ResourceId): boolean {
    return this.id === other.id;
  }
}
