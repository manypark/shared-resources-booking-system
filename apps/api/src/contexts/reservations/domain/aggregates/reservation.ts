import { ReservationId } from '../value-objects/reservation-id.js';
import { ReservationPeriod } from '../value-objects/reservation-period.js';
import { ReservationSnapshot } from '../value-objects/reservation-snapshot.js';
import { RESERVATION_STATUS, type ReservationStatus } from '../value-objects/reservation-status.js';

const MINIMUM_CANCELLATION_NOTICE_MS = 15 * 60 * 1_000;

export interface CreateReservationProps {
  id: ReservationId;
  userId: string;
  resourceId: string;
  period: ReservationPeriod;
  snapshot: ReservationSnapshot;
  createdAt: Date;
}

export interface RestoreReservationProps extends CreateReservationProps {
  status: ReservationStatus;
  cancelledAt: Date | null;
}

export const RESERVATION_ERROR_CODES = {
  INVALID_USER_ID: 'INVALID_USER_ID',
  INVALID_RESOURCE_ID: 'INVALID_RESOURCE_ID',
  INVALID_CREATED_AT: 'INVALID_CREATED_AT',
  INVALID_CANCELLATION_TIME: 'INVALID_CANCELLATION_TIME',
  USER_NOT_AUTHORIZED_TO_CANCEL: 'USER_NOT_AUTHORIZED_TO_CANCEL',
  RESERVATION_ALREADY_CANCELLED: 'RESERVATION_ALREADY_CANCELLED',
  CANCELLATION_DEADLINE_PASSED: 'CANCELLATION_DEADLINE_PASSED',
  CANCELLATION_BEFORE_CREATION: 'CANCELLATION_BEFORE_CREATION',
  CANCELLATION_STATE_MISMATCH: 'CANCELLATION_STATE_MISMATCH',
} as const;

export type ReservationErrorCode = (typeof RESERVATION_ERROR_CODES)[keyof typeof RESERVATION_ERROR_CODES];

export class ReservationDomainError extends Error {
  constructor(
    readonly code: ReservationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ReservationDomainError';
  }
}

export class Reservation {
  private statusValue: ReservationStatus;
  private cancelledAtMilliseconds: number | null;

  private constructor(
    private readonly id: ReservationId,
    private readonly userIdValue: string,
    private readonly resourceIdValue: string,
    private readonly period: ReservationPeriod,
    private readonly snapshot: ReservationSnapshot,
    private readonly createdAtMilliseconds: number,
  ) {
    this.statusValue = RESERVATION_STATUS.CONFIRMED;
    this.cancelledAtMilliseconds = null;
  }

  static create(props: CreateReservationProps): Reservation {
    if (!props.userId.trim()) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_USER_ID,
        'Reservation user ID cannot be empty.',
      );
    }

    if (!props.resourceId.trim()) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_RESOURCE_ID,
        'Reservation resource ID cannot be empty.',
      );
    }

    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_CREATED_AT,
        'Reservation creation date must be valid.',
      );
    }

    return new Reservation(
      props.id,
      props.userId,
      props.resourceId,
      props.period,
      props.snapshot,
      createdAtMilliseconds,
    );
  }

  static restore(props: RestoreReservationProps) : Reservation {
    const userId = props.userId.trim();
    const resourceId = props.resourceId.trim();

    if (!userId) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_USER_ID,
        'Reservation user ID cannot be empty.',
      );
    }

    if (!resourceId) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_RESOURCE_ID,
        'Reservation resource ID cannot be empty.',
      );
    }

    const createdAtMilliseconds = props.createdAt.getTime();

    if (!Number.isFinite(createdAtMilliseconds)) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_CREATED_AT,
        'Reservation creation date must be valid.',
      );
    }

    let cancelledAtMilliseconds: number | null = null;

    if (props.cancelledAt !== null) {
      cancelledAtMilliseconds = props.cancelledAt.getTime();

      if (!Number.isFinite(cancelledAtMilliseconds)) {
        throw new ReservationDomainError(
          RESERVATION_ERROR_CODES.INVALID_CANCELLATION_TIME,
          'Cancellation date must be valid.',
        );
      }

      if (cancelledAtMilliseconds < createdAtMilliseconds) {
        throw new ReservationDomainError(
          RESERVATION_ERROR_CODES.CANCELLATION_BEFORE_CREATION,
          'Reservation cannot be cancelled before it was created.',
        );
      }
    }

    const isCancelled = props.status === RESERVATION_STATUS.CANCELLED;

    if (isCancelled !== (cancelledAtMilliseconds !== null)) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.CANCELLATION_STATE_MISMATCH,
        'Reservation status and cancellation date are inconsistent.',
      );
    }

    if (cancelledAtMilliseconds !== null) {
      const latestAllowedCancellationTime =
        props.period.startAt.getTime() - MINIMUM_CANCELLATION_NOTICE_MS;

      if (cancelledAtMilliseconds > latestAllowedCancellationTime) {
        throw new ReservationDomainError(
          RESERVATION_ERROR_CODES.CANCELLATION_DEADLINE_PASSED,
          'Reservation cancellation does not respect the 15-minute notice.',
        );
      }
    }

    const reservation = new Reservation(
      props.id,
      userId,
      resourceId,
      props.period,
      props.snapshot,
      createdAtMilliseconds,
    );

    reservation.statusValue = props.status;
    reservation.cancelledAtMilliseconds = cancelledAtMilliseconds;

    return reservation;
  }

  cancel(requesterUserId: string, cancelledAt: Date): void {
    if (requesterUserId !== this.userIdValue) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.USER_NOT_AUTHORIZED_TO_CANCEL,
        'Only the user who created the reservation can cancel it.',
      );
    }

    if (this.statusValue === RESERVATION_STATUS.CANCELLED) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.RESERVATION_ALREADY_CANCELLED,
        'Reservation has already been cancelled.',
      );
    }

    const cancellationTime = cancelledAt.getTime();

    if (!Number.isFinite(cancellationTime)) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.INVALID_CANCELLATION_TIME,
        'Cancellation date must be valid.',
      );
    }

    if (cancellationTime < this.createdAtMilliseconds) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.CANCELLATION_BEFORE_CREATION,
        'Reservation cannot be cancelled before it was created.',
      );
    }

    const latestAllowedCancellationTime =
      this.period.startAt.getTime() - MINIMUM_CANCELLATION_NOTICE_MS;

    if (cancellationTime > latestAllowedCancellationTime) {
      throw new ReservationDomainError(
        RESERVATION_ERROR_CODES.CANCELLATION_DEADLINE_PASSED,
        'Reservations must be cancelled at least 15 minutes before starting.',
      );
    }

    this.statusValue = RESERVATION_STATUS.CANCELLED;
    this.cancelledAtMilliseconds = cancellationTime;
  }

  get reservationId(): ReservationId {
    return this.id;
  }

  get userId(): string {
    return this.userIdValue;
  }

  get resourceId(): string {
    return this.resourceIdValue;
  }

  get reservationPeriod(): ReservationPeriod {
    return this.period;
  }

  get reservationSnapshot(): ReservationSnapshot {
    return this.snapshot;
  }

  get status(): ReservationStatus {
    return this.statusValue;
  }

  get createdAt(): Date {
    return new Date(this.createdAtMilliseconds);
  }

  get cancelledAt(): Date | null {
    return this.cancelledAtMilliseconds === null
      ? null
      : new Date(this.cancelledAtMilliseconds);
  }
}
