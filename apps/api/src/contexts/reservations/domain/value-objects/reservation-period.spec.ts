import { describe, expect, it } from 'vitest';
import {
  InvalidReservationPeriodError,
  ReservationPeriod,
} from './reservation-period.js';

describe('ReservationPeriod', () => {
  const start = new Date('2026-12-10T10:00:00.000Z');
  const end = new Date('2026-12-10T11:00:00.000Z');

  it('should create a valid period', () => {
    const period = ReservationPeriod.create(start, end);

    expect(period.startAt).toEqual(start);
    expect(period.endAt).toEqual(end);
  });

  it('should reject invalid dates', () => {
    expect(() => ReservationPeriod.create(new Date('invalid'), end)).toThrow(
      InvalidReservationPeriodError,
    );
  });

  it('should reject an end before the start', () => {
    expect(() => ReservationPeriod.create(end, start)).toThrow(
      InvalidReservationPeriodError,
    );
  });

  it('should reject an empty interval', () => {
    expect(() => ReservationPeriod.create(start, start)).toThrow(
      InvalidReservationPeriodError,
    );
  });

  it('should calculate duration in minutes', () => {
    const period = ReservationPeriod.create(start, end);

    expect(period.durationInMinutes()).toBe(60);
  });

  it('should detect overlapping periods', () => {
    const first = ReservationPeriod.create(start, end);

    const second = ReservationPeriod.create(
      new Date('2026-12-10T10:30:00.000Z'),
      new Date('2026-12-10T11:30:00.000Z'),
    );

    expect(first.overlaps(second)).toBe(true);
  });

  it('should allow consecutive periods without overlap', () => {
    const first = ReservationPeriod.create(start, end);

    const second = ReservationPeriod.create(
      end,
      new Date('2026-12-10T12:00:00.000Z'),
    );

    expect(first.overlaps(second)).toBe(false);
  });

  it('should not include its ending instant', () => {
    const period = ReservationPeriod.create(start, end);

    expect(period.contains(start)).toBe(true);
    expect(period.contains(end)).toBe(false);
  });

  it('should protect its internal dates from external mutation', () => {
    const period = ReservationPeriod.create(start, end);

    period.startAt.setFullYear(2000);

    expect(period.startAt).toEqual(start);
  });
});
