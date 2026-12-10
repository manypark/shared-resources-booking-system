export class InvalidSessionIdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidSessionIdError';
  }
}

export class SessionId {
  private constructor(private readonly id: string) {}

  static create(value: string): SessionId {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidSessionIdError('Session ID cannot be empty.');
    }

    return new SessionId(normalized);
  }

  get value(): string {
    return this.id;
  }

  equals(other: SessionId): boolean {
    return this.id === other.id;
  }
}
