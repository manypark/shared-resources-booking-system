import { describe, expect, it, vi } from 'vitest';

import type { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import type { Clock } from '../../../../../shared/application/contracts/clock.js';

import { Reservation } from '../../../domain/aggregates/reservation.js';
import type { ReservationRepository } from '../../../domain/repositories/reservation.repository.js';

import { ReservationId } from '../../../domain/value-objects/reservation-id.js';
import { ReservationPeriod } from '../../../domain/value-objects/reservation-period.js';
import { ReservationSnapshot } from '../../../domain/value-objects/reservation-snapshot.js';
import { RESERVATION_STATUS } from '../../../domain/value-objects/reservation-status.js';
import { ReservationNotFoundError } from '../../errors/reservations-errors.js';
import { CancelReservationUseCase } from './cancel-reservation.use-case.js';

const now = new Date('2026-12-11T09:00:00-06:00');

const actor: AuthenticatedActor = {
  userId: 'user-1',
  sessionId: 'session-1',
  role: 'USER',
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

const createHarness = (reservation: Reservation | null) => {
  const findById = vi.fn(
    async (_id: ReservationId): Promise<Reservation | null> => reservation,
  );

  const save = vi.fn(async (_reservation: Reservation): Promise<void> => {});

  const reservationRepository: ReservationRepository = {
    findById,
    save,
  };

  const clock: Clock = {
    now: () => now,
  };

  const useCase = new CancelReservationUseCase(reservationRepository, clock);

  return {
    useCase,
    findById,
    save,
  };
};

describe('CancelReservationUseCase', () => {
  it('cancels a reservation and persists the changes', async () => {
    const reservation = createReservation();
    const { useCase, findById, save } = createHarness(reservation);

    await useCase.execute({
      reservationId: 'reservation-1',
      actor,
    });

    expect(findById).toHaveBeenCalledOnce();
    expect(reservation.status).toBe(RESERVATION_STATUS.CANCELLED);
    expect(reservation.cancelledAt).toEqual(now);
    expect(save).toHaveBeenCalledWith(reservation);
    expect(save).toHaveBeenCalledOnce();
  });

  it('throws an error when the reservation does not exist', async () => {
    const { useCase, save } = createHarness(null);

    await expect(
      useCase.execute({
        reservationId: 'reservation-1',
        actor,
      }),
    ).rejects.toBeInstanceOf(ReservationNotFoundError);

    expect(save).not.toHaveBeenCalled();
  });

  it('does not persist the reservation when the actor is not its owner', async () => {
    const reservation = createReservation();
    const { useCase, save } = createHarness(reservation);

    await expect(
      useCase.execute({
        reservationId: 'reservation-1',
        actor: {
          ...actor,
          userId: 'user-2',
        },
      }),
    ).rejects.toMatchObject({
      code: 'USER_NOT_AUTHORIZED_TO_CANCEL',
    });

    expect(reservation.status).toBe(RESERVATION_STATUS.CONFIRMED);
    expect(save).not.toHaveBeenCalled();
  });

  it('does not persist the reservation when the cancellation deadline has passed', async () => {
    const reservation = createReservation();

    const lateClock: Clock = {
      now: () => new Date('2026-12-11T09:46:00-06:00'),
    };

    const findById = vi.fn(
      async (_id: ReservationId): Promise<Reservation | null> => reservation,
    );

    const save = vi.fn(async (_reservation: Reservation): Promise<void> => {});

    const repository: ReservationRepository = {
      findById,
      save,
    };

    const useCase = new CancelReservationUseCase(repository, lateClock);

    await expect(
      useCase.execute({
        reservationId: 'reservation-1',
        actor,
      }),
    ).rejects.toMatchObject({
      code: 'CANCELLATION_DEADLINE_PASSED',
    });

    expect(reservation.status).toBe(RESERVATION_STATUS.CONFIRMED);
    expect(save).not.toHaveBeenCalled();
  });
});
