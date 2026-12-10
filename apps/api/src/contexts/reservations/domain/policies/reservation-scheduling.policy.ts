import { ReservationPeriod } from '../value-objects/reservation-period.js';

export const RESERVATION_SCHEDULING_ERROR_CODES = {
  INVALID_CURRENT_TIME: 'INVALID_CURRENT_TIME',
  MINIMUM_ADVANCE_TIME_NOT_MET: 'MINIMUM_ADVANCE_TIME_NOT_MET',
  MAXIMUM_ADVANCE_TIME_EXCEEDED: 'MAXIMUM_ADVANCE_TIME_EXCEEDED',
  MINIMUM_DURATION_NOT_MET: 'MINIMUM_DURATION_NOT_MET',
  CROSS_DAY_RESERVATION_NOT_ALLOWED: 'CROSS_DAY_RESERVATION_NOT_ALLOWED',
  WEEKEND_RESERVATION_NOT_ALLOWED: 'WEEKEND_RESERVATION_NOT_ALLOWED',
  OUTSIDE_OPERATING_HOURS: 'OUTSIDE_OPERATING_HOURS',
} as const;

export type ReservationSchedulingErrorCode =
  (typeof RESERVATION_SCHEDULING_ERROR_CODES)[keyof typeof RESERVATION_SCHEDULING_ERROR_CODES];

export class ReservationSchedulingError extends Error {
  constructor(
    readonly code: ReservationSchedulingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ReservationSchedulingError';
  }
}

interface LocalDateTime {
  year: string;
  month: string;
  day: string;
  weekday: string;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

export class ReservationSchedulingPolicy {
  private static readonly TIME_ZONE = 'America/Mexico_City';

  private static readonly MINIMUM_ADVANCE_MS = 60 * 60 * 1_000;

  private static readonly MAXIMUM_ADVANCE_MS = 15 * 24 * 60 * 60 * 1_000;

  private static readonly MINIMUM_DURATION_MS = 30 * 60 * 1_000;

  private static readonly OPENING_TIME_MS = 8 * 60 * 60 * 1_000;

  private static readonly CLOSING_TIME_MS = 17 * 60 * 60 * 1_000;

  private readonly dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: ReservationSchedulingPolicy.TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  validate(period: ReservationPeriod, now: Date): void {
    const currentTime = now.getTime();

    if (!Number.isFinite(currentTime)) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.INVALID_CURRENT_TIME,
        'The current date must be valid.',
      );
    }

    const startTime = period.startAt.getTime();

    if (
      startTime <
      currentTime + ReservationSchedulingPolicy.MINIMUM_ADVANCE_MS
    ) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.MINIMUM_ADVANCE_TIME_NOT_MET,
        'Reservations must be scheduled at least one hour in advance.',
      );
    }

    if (
      startTime >
      currentTime + ReservationSchedulingPolicy.MAXIMUM_ADVANCE_MS
    ) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.MAXIMUM_ADVANCE_TIME_EXCEEDED,
        'Reservations cannot be scheduled more than 15 days in advance.',
      );
    }

    if (period.durationInMinutes() < 30) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.MINIMUM_DURATION_NOT_MET,
        'Reservations must last at least 30 minutes.',
      );
    }

    const start = this.getLocalDateTime(period.startAt);
    const end = this.getLocalDateTime(period.endAt);

    if (
      start.year !== end.year ||
      start.month !== end.month ||
      start.day !== end.day
    ) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.CROSS_DAY_RESERVATION_NOT_ALLOWED,
        'Reservations cannot cross into another calendar day.',
      );
    }

    if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(start.weekday)) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.WEEKEND_RESERVATION_NOT_ALLOWED,
        'Reservations are only allowed from Monday to Friday.',
      );
    }

    const startTimeOfDay = this.getTimeOfDayInMilliseconds(start);
    const endTimeOfDay = this.getTimeOfDayInMilliseconds(end);

    if (
      startTimeOfDay < ReservationSchedulingPolicy.OPENING_TIME_MS ||
      endTimeOfDay > ReservationSchedulingPolicy.CLOSING_TIME_MS
    ) {
      throw new ReservationSchedulingError(
        RESERVATION_SCHEDULING_ERROR_CODES.OUTSIDE_OPERATING_HOURS,
        'Reservations must be scheduled between 08:00 and 17:00.',
      );
    }
  }

  private getLocalDateTime(date: Date): LocalDateTime {
    const parts = this.dateTimeFormatter.formatToParts(date);

    const getPart = (type: Intl.DateTimeFormatPartTypes): string => {
      const part = parts.find((item) => item.type === type);

      if (!part) {
        throw new Error(`Missing date-time part: ${type}`);
      }

      return part.value;
    };

    return {
      year: getPart('year'),
      month: getPart('month'),
      day: getPart('day'),
      weekday: getPart('weekday'),
      hour: Number(getPart('hour')),
      minute: Number(getPart('minute')),
      second: Number(getPart('second')),
      millisecond: date.getUTCMilliseconds(),
    };
  }

  private getTimeOfDayInMilliseconds(date: LocalDateTime): number {
    return (
      date.hour * 60 * 60 * 1_000 +
      date.minute * 60 * 1_000 +
      date.second * 1_000 +
      date.millisecond
    );
  }
}
