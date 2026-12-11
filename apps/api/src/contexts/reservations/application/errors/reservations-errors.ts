export class ResourceUnavailableError extends Error {
  constructor() {
    super('The requested resource is unavailable.');
    this.name = 'ResourceUnavailableError';
  }
}

export class ReservationConflictError extends Error {
  constructor() {
    super('The requested reservation period is unavailable.');
    this.name = 'ReservationConflictError';
  }
}

export class ReservationNotFoundError extends Error {
  constructor() {
    super('Reservation was not found.');
    this.name = 'ReservationNotFoundError';
  }
}