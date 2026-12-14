import { describe, expect, it, vi } from 'vitest';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';
import { ReservationRepository } from '../../../domain/repositories/reservation.repository.js';
import { ReservationAvailabilityReader } from '../../contracts/reservation-availability-reader.js';
import {
  ResourceReservationReader,
  ReservableResource,
} from '../../contracts/resource-reservation-reader.js';
import { Reservation } from '../../../domain/aggregates/reservation.js';
import { ReservationSchedulingPolicy } from '../../../domain/policies/reservation-scheduling.policy.js';
import { ReservationPeriod } from '../../../domain/value-objects/reservation-period.js';
import { ResourceUnavailableError, ReservationConflictError } from '../../errors/reservations-errors.js';
import { CreateReservationUseCase } from './create-reservation.use-case.js';

const now = new Date('2026-12-10T08:00:00-06:00');

const actor: AuthenticatedActor = {
  userId: 'user-1',
  sessionId: 'session-1',
  role: 'USER',
};

const resource: ReservableResource = {
  resourceId: 'resource-1',
  name: 'Conference Room A',
  status: 'ACTIVE',
  categoryId: 'rooms',
  categoryLabel: 'Meeting Rooms',
  svgKey: 'meeting-room',
  location: 'Floor 2',
};

const createInput = () => ({
  resourceId: 'resource-1',
  startAt: new Date('2026-12-11T09:00:00-06:00'),
  endAt: new Date('2026-12-11T10:00:00-06:00'),
  actor,
});

const createHarness = (
  options: {
    resource?: ReservableResource | null;
    hasOverlap?: boolean;
  } = {},
) => {
  const selectedResource =
    options.resource === undefined ? resource : options.resource;

  const findById = vi.fn(
    async (_resourceId: string): Promise<ReservableResource | null> =>
      selectedResource,
  );

  const hasOverlap = vi.fn(
    async (_resourceId: string, _period: ReservationPeriod): Promise<boolean> =>
      options.hasOverlap ?? false,
  );

  const save = vi.fn(async (_reservation: Reservation): Promise<void> => {});

  const generate = vi.fn(() => 'reservation-generated-1');

  const reservationRepository: ReservationRepository = {
    findById: vi.fn(),
    save,
  };

  const resourceReader: ResourceReservationReader = {
    findById,
  };

  const availabilityReader: ReservationAvailabilityReader = {
    hasOverlap,
  };

  const clock: Clock = {
    now: () => new Date(now),
  };

  const idGenerator: IdGenerator = {
    generate,
  };

  const useCase = new CreateReservationUseCase(
    reservationRepository,
    resourceReader,
    availabilityReader,
    new ReservationSchedulingPolicy(),
    clock,
    idGenerator,
  );

  return {
    useCase,
    findById,
    hasOverlap,
    save,
    generate,
  };
};

describe('CreateReservationUseCase', () => {
  it('creates and persists a reservation successfully', async () => {
    const { useCase, findById, hasOverlap, save, generate } = createHarness();

    const result = await useCase.execute(createInput());

    expect(result.reservationId).toBe('reservation-generated-1');
    expect(findById).toHaveBeenCalledWith('resource-1');
    expect(hasOverlap).toHaveBeenCalledOnce();
    expect(generate).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledOnce();

    const savedReservation = save.mock.calls[0]?.[0];

    expect(savedReservation?.userId).toBe('user-1');
    expect(savedReservation?.resourceId).toBe('resource-1');
    expect(savedReservation?.reservationSnapshot.resourceName).toBe(
      'Conference Room A',
    );
    expect(savedReservation?.reservationSnapshot.svgKey).toBe('meeting-room');
  });

  it('rejects a reservation when the resource does not exist', async () => {
    const { useCase, hasOverlap, save } = createHarness({
      resource: null,
    });

    await expect(useCase.execute(createInput())).rejects.toBeInstanceOf(
      ResourceUnavailableError,
    );

    expect(hasOverlap).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it.each(['INACTIVE', 'DELETED'] as const)(
    'rejects a resource with status %s',
    async (status) => {
      const { useCase, hasOverlap, save } = createHarness({
        resource: {
          ...resource,
          status,
        },
      });

      await expect(useCase.execute(createInput())).rejects.toBeInstanceOf(
        ResourceUnavailableError,
      );

      expect(hasOverlap).not.toHaveBeenCalled();
      expect(save).not.toHaveBeenCalled();
    },
  );

  it('rejects a reservation when an overlapping reservation exists', async () => {
    const { useCase, save, generate } = createHarness({
      hasOverlap: true,
    });

    await expect(useCase.execute(createInput())).rejects.toBeInstanceOf(
      ReservationConflictError,
    );

    expect(generate).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an invalid reservation period', async () => {
    const { useCase, findById, save } = createHarness();

    await expect(
      useCase.execute({
        ...createInput(),
        startAt: new Date('2026-12-11T10:00:00-06:00'),
        endAt: new Date('2026-12-11T09:00:00-06:00'),
      }),
    ).rejects.toThrow();

    expect(findById).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a reservation that violates scheduling rules', async () => {
    const { useCase, findById, save } = createHarness();

    await expect(
      useCase.execute({
        ...createInput(),
        startAt: new Date('2026-12-11T09:00:00-06:00'),
        endAt: new Date('2026-12-11T09:20:00-06:00'),
      }),
    ).rejects.toMatchObject({
      code: 'MINIMUM_DURATION_NOT_MET',
    });

    expect(findById).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
