export class InvalidUserIdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidUserIdError';
  }
}

export class UserId {
  private constructor(private readonly id: string) {}

  static create(value: string): UserId {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidUserIdError('User ID cannot be empty.');
    }

    return new UserId(normalized);
  }

  get value(): string {
    return this.id;
  }

  equals(other: UserId): boolean {
    return this.id === other.id;
  }
}
