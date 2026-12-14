import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { IdGenerator } from '../../../../../shared/application/contracts/id-generator.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';
import { ReservationRepository } from '../../../domain/repositories/reservation.repository.js';
import { Reservation } from '../../../domain/aggregates/reservation.js';
import { ReservationId } from '../../../domain/value-objects/reservation-id.js';
import { ReservationPeriod } from '../../../domain/value-objects/reservation-period.js';
import { ReservationSnapshot } from '../../../domain/value-objects/reservation-snapshot.js';
import { ReservationSchedulingPolicy } from '../../../domain/policies/reservation-scheduling.policy.js';
import { ResourceReservationReader } from '../../contracts/resource-reservation-reader.js';
import { ReservationAvailabilityReader } from '../../contracts/reservation-availability-reader.js';
import { ResourceUnavailableError, ReservationConflictError } from '../../errors/reservations-errors.js';

export interface CreateReservationInput {
  readonly resourceId: string;
  readonly startAt: Date;
  readonly endAt: Date;
  readonly actor: AuthenticatedActor;
}

export interface CreateReservationOutput {
  readonly reservationId: string;
}

export class CreateReservationUseCase {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly resourceReader: ResourceReservationReader,
    private readonly availabilityReader: ReservationAvailabilityReader,
    private readonly schedulingPolicy: ReservationSchedulingPolicy,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
  ) {}

  async execute(
    input: CreateReservationInput,
  ): Promise<CreateReservationOutput> {
    const now = this.clock.now();

    const period = ReservationPeriod.create(input.startAt, input.endAt);

    this.schedulingPolicy.validate(period, now);

    const resource = await this.resourceReader.findById(input.resourceId);

    if (!resource || resource.status !== 'ACTIVE') {
      throw new ResourceUnavailableError();
    }

    const hasOverlap = await this.availabilityReader.hasOverlap(
      resource.resourceId,
      period,
    );

    if (hasOverlap) {
      throw new ReservationConflictError();
    }

    const snapshot = ReservationSnapshot.create({
      resourceName: resource.name,
      categoryId: resource.categoryId,
      categoryLabel: resource.categoryLabel,
      svgKey: resource.svgKey,
      location: resource.location,
    });

    const reservationId = ReservationId.create(this.idGenerator.generate());

    const reservation = Reservation.create({
      id: reservationId,
      userId: input.actor.userId,
      resourceId: resource.resourceId,
      period,
      snapshot,
      createdAt: now,
    });

    await this.reservationRepository.save(reservation);

    return {
      reservationId: reservationId.value,
    };
  }
}
