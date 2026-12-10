export class InvalidResourceNameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidResourceNameError';
  }
}

export class ResourceName {
  private constructor(private readonly name: string) {}

  static create(value: string): ResourceName {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidResourceNameError('Resource name cannot be empty.');
    }

    return new ResourceName(normalized);
  }

  get value(): string {
    return this.name;
  }

  equals(other: ResourceName): boolean {
    return this.name === other.name;
  }
}
