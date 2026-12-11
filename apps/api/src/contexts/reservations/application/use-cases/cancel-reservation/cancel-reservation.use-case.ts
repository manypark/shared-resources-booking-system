import { Clock } from '../../../../../shared/application/contracts/clock.js';
import { ReservationNotFoundError } from '../../errors/reservations-errors.js';
import { ReservationId } from '../../../domain/value-objects/reservation-id.js';
import { ReservationRepository } from '../../../domain/repositories/reservation.repository.js';
import { AuthenticatedActor } from '../../../../../shared/application/contracts/authenticated-actor.js';

export interface CancelReservationInput {
  readonly reservationId: string;
  readonly actor: AuthenticatedActor;
}

export class CancelReservationUseCase {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: CancelReservationInput): Promise<void> {
    const reservationId = ReservationId.create(input.reservationId);

    const reservation =
      await this.reservationRepository.findById(reservationId);

    if (!reservation) {
      throw new ReservationNotFoundError();
    }

    reservation.cancel(input.actor.userId, this.clock.now());

    await this.reservationRepository.save(reservation);
  }
}
