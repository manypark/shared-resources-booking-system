export class InvalidReservationPeriodError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReservationPeriodError';
  }
}

export class ReservationPeriod {
  private constructor(
    private readonly startAtMilliseconds: number,
    private readonly endAtMilliseconds: number,
  ) {}

  static create(startAt: Date, endAt: Date): ReservationPeriod {
    const start = startAt.getTime();
    const end = endAt.getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      throw new InvalidReservationPeriodError(
        'Reservation dates must be valid.',
      );
    }

    if (start >= end) {
      throw new InvalidReservationPeriodError(
        'Reservation end must be after its start.',
      );
    }

    return new ReservationPeriod(start, end);
  }

  get startAt(): Date {
    return new Date(this.startAtMilliseconds);
  }

  get endAt(): Date {
    return new Date(this.endAtMilliseconds);
  }

  durationInMinutes(): number {
    return (this.endAtMilliseconds - this.startAtMilliseconds) / 60_000;
  }

  overlaps(other: ReservationPeriod): boolean {
    return (
      this.startAtMilliseconds < other.endAtMilliseconds &&
      other.startAtMilliseconds < this.endAtMilliseconds
    );
  }

  contains(instant: Date): boolean {
    const timestamp = instant.getTime();

    if (!Number.isFinite(timestamp)) {
      return false;
    }

    return (
      timestamp >= this.startAtMilliseconds &&
      timestamp < this.endAtMilliseconds
    );
  }
}
