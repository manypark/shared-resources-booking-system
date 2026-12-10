import { describe, expect, it } from 'vitest';

import { ReservationPeriod } from '../value-objects/reservation-period.js';
import {
  ReservationSchedulingError,
  ReservationSchedulingErrorCode,
  ReservationSchedulingPolicy,
} from './reservation-scheduling.policy.js';

describe('ReservationSchedulingPolicy', () => {
  const policy = new ReservationSchedulingPolicy();

  const createPeriod = (start: string, end: string): ReservationPeriod =>
    ReservationPeriod.create(new Date(start), new Date(end));

  const expectSchedulingError = (
    callback: () => void,
    expectedCode: ReservationSchedulingErrorCode,
  ): void => {
    try {
      callback();
      throw new Error('Expected a scheduling error to be thrown.');
    } catch (error) {
      expect(error).toBeInstanceOf(ReservationSchedulingError);
      expect((error as ReservationSchedulingError).code).toBe(expectedCode);
    }
  };

  it('accepts a valid reservation', () => {
    const period = createPeriod(
      '2026-12-11T09:00:00-06:00',
      '2026-12-11T10:00:00-06:00',
    );

    expect(() =>
      policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
    ).not.toThrow();
  });

  it('rejects an invalid current date', () => {
    const period = createPeriod(
      '2026-12-11T09:00:00-06:00',
      '2026-12-11T10:00:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('invalid')),
      'INVALID_CURRENT_TIME',
    );
  });

  it('rejects reservations with less than one hour of advance notice', () => {
    const period = createPeriod(
      '2026-12-11T08:59:00-06:00',
      '2026-12-11T09:30:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-11T08:00:00-06:00')),
      'MINIMUM_ADVANCE_TIME_NOT_MET',
    );
  });

  it('accepts a reservation exactly 15 days in advance', () => {
    const period = createPeriod(
      '2026-12-25T08:00:00-06:00',
      '2026-12-25T08:30:00-06:00',
    );

    expect(() =>
      policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
    ).not.toThrow();
  });

  it('rejects reservations more than 15 days in advance', () => {
    const period = createPeriod(
      '2026-12-25T08:01:00-06:00',
      '2026-12-25T08:31:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
      'MAXIMUM_ADVANCE_TIME_EXCEEDED',
    );
  });

  it('rejects reservations shorter than 30 minutes', () => {
    const period = createPeriod(
      '2026-12-11T09:00:00-06:00',
      '2026-12-11T09:29:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
      'MINIMUM_DURATION_NOT_MET',
    );
  });

  it('rejects reservations that cross into another day', () => {
    const period = createPeriod(
      '2026-12-11T16:30:00-06:00',
      '2026-12-12T08:30:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
      'CROSS_DAY_RESERVATION_NOT_ALLOWED',
    );
  });

  it('rejects reservations on weekends', () => {
    const period = createPeriod(
      '2026-12-12T09:00:00-06:00',
      '2026-12-12T10:00:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
      'WEEKEND_RESERVATION_NOT_ALLOWED',
    );
  });

  it('rejects reservations before opening time', () => {
    const period = createPeriod(
      '2026-12-11T07:59:00-06:00',
      '2026-12-11T08:30:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
      'OUTSIDE_OPERATING_HOURS',
    );
  });

  it('rejects reservations ending after closing time', () => {
    const period = createPeriod(
      '2026-12-11T16:30:00-06:00',
      '2026-12-11T17:01:00-06:00',
    );

    expectSchedulingError(
      () => policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
      'OUTSIDE_OPERATING_HOURS',
    );
  });

  it('accepts reservations ending exactly at 17:00', () => {
    const period = createPeriod(
      '2026-12-11T16:30:00-06:00',
      '2026-12-11T17:00:00-06:00',
    );

    expect(() =>
      policy.validate(period, new Date('2026-12-10T08:00:00-06:00')),
    ).not.toThrow();
  });
});
