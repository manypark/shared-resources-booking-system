export class InvalidReservationIdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReservationIdError';
  }
}

export class ReservationId {
  private constructor(private readonly id: string) {}

  static create(value: string): ReservationId {
    const normalized = value.trim();

    if (!normalized) {
      throw new InvalidReservationIdError('Reservation ID cannot be empty.');
    }

    return new ReservationId(normalized);
  }

  get value(): string {
    return this.id;
  }

  equals(other: ReservationId): boolean {
    return this.id === other.id;
  }
}
