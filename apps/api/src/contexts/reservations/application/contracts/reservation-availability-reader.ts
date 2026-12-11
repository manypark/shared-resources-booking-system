import type { ReservationPeriod } from '../../domain/value-objects/reservation-period.js';

export interface ReservationAvailabilityReader {
  /**
   * Returns true when an existing CONFIRMED reservation
   * overlaps the requested period for the resource.
   */
  hasOverlap(resourceId: string, period: ReservationPeriod): Promise<boolean>;
}
