export class InvalidResourceLocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidResourceLocationError';
  }
}

export class ResourceLocation {
  private constructor(private readonly location: string) {}

  static create(value: string): ResourceLocation {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidResourceLocationError(
        'Resource location cannot be empty.',
      );
    }

    return new ResourceLocation(normalized);
  }

  get value(): string {
    return this.location;
  }

  equals(other: ResourceLocation): boolean {
    return this.location === other.location;
  }
}
