import type { Reservation } from '../aggregates/reservation.js';
import type { ReservationId } from '../value-objects/reservation-id.js';

export interface ReservationRepository {
  findById(id: ReservationId): Promise<Reservation | null>;
  save(reservation: Reservation): Promise<void>;
}
