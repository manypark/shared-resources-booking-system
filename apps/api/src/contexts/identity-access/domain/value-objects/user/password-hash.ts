export class InvalidPasswordHashError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidPasswordHashError';
  }
}

export class PasswordHash {
  private constructor(private readonly hash: string) {}

  static create(value: string): PasswordHash {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidPasswordHashError('Password hash cannot be empty.');
    }

    return new PasswordHash(normalized);
  }

  get value(): string {
    return this.hash;
  }
}
