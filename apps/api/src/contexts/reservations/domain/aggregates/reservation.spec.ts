import { describe, expect, it } from 'vitest';

import { Reservation } from './reservation.js';
import { ReservationId } from '../value-objects/reservation-id.js';
import { ReservationPeriod } from '../value-objects/reservation-period.js';
import { RESERVATION_STATUS } from '../value-objects/reservation-status.js';
import { ReservationSnapshot } from '../value-objects/reservation-snapshot.js';

const captureError = (operation: () => unknown): unknown => {
  try {
    operation();
  } catch (error) {
    return error;
  }

  return undefined;
};

const createReservation = (): Reservation =>
  Reservation.create({
    id: ReservationId.create('reservation-1'),
    userId: 'user-1',
    resourceId: 'resource-1',
    period: ReservationPeriod.create(
      new Date('2026-12-11T10:00:00-06:00'),
      new Date('2026-12-11T11:00:00-06:00'),
    ),
    snapshot: ReservationSnapshot.create({
      resourceName: 'Conference Room A',
      categoryId: 'rooms',
      categoryLabel: 'Meeting Rooms',
      svgKey: 'meeting-room',
      location: 'Floor 2',
    }),
    createdAt: new Date('2026-12-10T08:00:00-06:00'),
  });

describe('Reservation', () => {
  it('creates a reservation with CONFIRMED status', () => {
    const reservation = createReservation();

    expect(reservation.status).toBe(RESERVATION_STATUS.CONFIRMED);
  });

  it('creates a reservation without a cancellation date', () => {
    const reservation = createReservation();

    expect(reservation.cancelledAt).toBeNull();
  });

  it('allows the owner to cancel the reservation', () => {
    const reservation = createReservation();

    reservation.cancel('user-1', new Date('2026-12-11T09:00:00-06:00'));

    expect(reservation.status).toBe(RESERVATION_STATUS.CANCELLED);
    expect(reservation.cancelledAt).toEqual(
      new Date('2026-12-11T09:00:00-06:00'),
    );
  });

  it('allows cancellation exactly 15 minutes before the reservation', () => {
    const reservation = createReservation();

    expect(() =>
      reservation.cancel('user-1', new Date('2026-12-11T09:45:00-06:00')),
    ).not.toThrow();
  });

  it('rejects cancellation with less than 15 minutes of notice', () => {
    const reservation = createReservation();

    expect(() =>
      reservation.cancel('user-1', new Date('2026-12-11T09:46:00-06:00')),
    ).toThrow(/at least 15 minutes/);
  });

  it('rejects cancellation by a different user', () => {
    const reservation = createReservation();

    expect(() =>
      reservation.cancel('user-2', new Date('2026-12-11T09:00:00-06:00')),
    ).toThrow(/Only the user who created/);
  });

  it('rejects cancellation before the reservation was created', () => {
    const reservation = createReservation();

    expect(() =>
      reservation.cancel('user-1', new Date('2026-12-10T07:59:00-06:00')),
    ).toThrow(/before it was created/);
  });

  it('rejects an invalid cancellation date', () => {
    const reservation = createReservation();

    expect(() => reservation.cancel('user-1', new Date('invalid'))).toThrow(
      /Cancellation date must be valid/,
    );
  });

  it('does not allow a reservation to be cancelled twice', () => {
    const reservation = createReservation();

    reservation.cancel('user-1', new Date('2026-12-11T09:00:00-06:00'));

    expect(() =>
      reservation.cancel('user-1', new Date('2026-12-11T09:01:00-06:00')),
    ).toThrow(/already been cancelled/);
  });

  it('preserves the resource snapshot', () => {
    const reservation = createReservation();

    expect(reservation.reservationSnapshot.resourceName).toBe(
      'Conference Room A',
    );
    expect(reservation.reservationSnapshot.categoryLabel).toBe('Meeting Rooms');
    expect(reservation.reservationSnapshot.svgKey).toBe('meeting-room');
    expect(reservation.reservationSnapshot.location).toBe('Floor 2');
  });

  it('restores a confirmed reservation', () => {
    const reservation = Reservation.restore({
      id: ReservationId.create('reservation-1'),
      userId: 'user-1',
      resourceId: 'resource-1',
      period: ReservationPeriod.create(
        new Date('2026-12-11T10:00:00-06:00'),
        new Date('2026-12-11T11:00:00-06:00'),
      ),
      snapshot: ReservationSnapshot.create({
        resourceName: 'Conference Room A',
        categoryId: 'rooms',
        categoryLabel: 'Meeting Rooms',
        svgKey: 'meeting-room',
        location: 'Floor 2',
      }),
      status: RESERVATION_STATUS.CONFIRMED,
      createdAt: new Date('2026-12-10T08:00:00-06:00'),
      cancelledAt: null,
    });

    expect(reservation.status).toBe(RESERVATION_STATUS.CONFIRMED);
    expect(reservation.cancelledAt).toBeNull();
  });

  it('restores a cancelled reservation', () => {
    const cancelledAt = new Date('2026-12-11T09:00:00-06:00');

    const reservation = Reservation.restore({
      id: ReservationId.create('reservation-1'),
      userId: 'user-1',
      resourceId: 'resource-1',
      period: ReservationPeriod.create(
        new Date('2026-12-11T10:00:00-06:00'),
        new Date('2026-12-11T11:00:00-06:00'),
      ),
      snapshot: ReservationSnapshot.create({
        resourceName: 'Conference Room A',
        categoryId: 'rooms',
        categoryLabel: 'Meeting Rooms',
        svgKey: 'meeting-room',
        location: 'Floor 2',
      }),
      status: RESERVATION_STATUS.CANCELLED,
      createdAt: new Date('2026-12-10T08:00:00-06:00'),
      cancelledAt,
    });

    expect(reservation.status).toBe(RESERVATION_STATUS.CANCELLED);
    expect(reservation.cancelledAt).toEqual(cancelledAt);
  });

  it('rejects inconsistent cancellation state', () => {
    const error = captureError(() =>
      Reservation.restore({
        id: ReservationId.create('reservation-1'),
        userId: 'user-1',
        resourceId: 'resource-1',
        period: ReservationPeriod.create(
          new Date('2026-12-11T10:00:00-06:00'),
          new Date('2026-12-11T11:00:00-06:00'),
        ),
        snapshot: ReservationSnapshot.create({
          resourceName: 'Conference Room A',
          categoryId: 'rooms',
          categoryLabel: 'Meeting Rooms',
          svgKey: 'meeting-room',
        }),
        status: RESERVATION_STATUS.CONFIRMED,
        createdAt: new Date('2026-12-10T08:00:00-06:00'),
        cancelledAt: new Date('2026-12-11T09:00:00-06:00'),
      }),
    );

    expect(error).toMatchObject({
      code: 'CANCELLATION_STATE_MISMATCH',
    });
  });

  it('rejects a cancellation before reservation creation', () => {
    expect(() =>
      Reservation.restore({
        id: ReservationId.create('reservation-1'),
        userId: 'user-1',
        resourceId: 'resource-1',
        period: ReservationPeriod.create(
          new Date('2026-12-11T10:00:00-06:00'),
          new Date('2026-12-11T11:00:00-06:00'),
        ),
        snapshot: ReservationSnapshot.create({
          resourceName: 'Conference Room A',
          categoryId: 'rooms',
          categoryLabel: 'Meeting Rooms',
          svgKey: 'meeting-room',
        }),
        status: RESERVATION_STATUS.CANCELLED,
        createdAt: new Date('2026-12-10T08:00:00-06:00'),
        cancelledAt: new Date('2026-12-10T07:00:00-06:00'),
      }),
    ).toThrow(/before it was created/);
  });

  it('rejects a restored cancellation that violates the 15-minute notice', () => {
    const error = captureError(() =>
      Reservation.restore({
        id: ReservationId.create('reservation-1'),
        userId: 'user-1',
        resourceId: 'resource-1',
        period: ReservationPeriod.create(
          new Date('2026-12-11T10:00:00-06:00'),
          new Date('2026-12-11T11:00:00-06:00'),
        ),
        snapshot: ReservationSnapshot.create({
          resourceName: 'Conference Room A',
          categoryId: 'rooms',
          categoryLabel: 'Meeting Rooms',
          svgKey: 'meeting-room',
        }),
        status: RESERVATION_STATUS.CANCELLED,
        createdAt: new Date('2026-12-10T08:00:00-06:00'),
        cancelledAt: new Date('2026-12-11T09:46:00-06:00'),
      }),
    );

    expect(error).toMatchObject({
      code: 'CANCELLATION_DEADLINE_PASSED',
    });
  });
});
