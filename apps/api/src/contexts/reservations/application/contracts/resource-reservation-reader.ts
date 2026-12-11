export interface ReservableResource {
  readonly resourceId: string;
  readonly name: string;
  readonly status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  readonly categoryId: string;
  readonly categoryLabel: string;
  readonly svgKey: string;
  readonly location: string | null;
}

export interface ResourceReservationReader {
  findById(resourceId: string): Promise<ReservableResource | null>;
}
