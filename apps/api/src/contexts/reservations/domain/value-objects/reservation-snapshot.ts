export interface ReservationSnapshotProps {
  resourceName: string;
  categoryId: string;
  categoryLabel: string;
  svgKey: string;
  location?: string | null;
}

export class InvalidReservationSnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReservationSnapshotError';
  }
}

export class ReservationSnapshot {
  private constructor(
    private readonly props: {
      resourceName: string;
      categoryId: string;
      categoryLabel: string;
      svgKey: string;
      location: string | null;
    },
  ) {}

  static create(props: ReservationSnapshotProps): ReservationSnapshot {
    const resourceName = props.resourceName.trim();
    const categoryId = props.categoryId.trim();
    const categoryLabel = props.categoryLabel.trim();
    const svgKey = props.svgKey.trim();

    if (!resourceName || !categoryId || !categoryLabel || !svgKey) {
      throw new InvalidReservationSnapshotError(
        'Resource snapshot required fields cannot be empty.',
      );
    }

    return new ReservationSnapshot({
      resourceName,
      categoryId,
      categoryLabel,
      svgKey,
      location: props.location?.trim() || null,
    });
  }

  get resourceName(): string {
    return this.props.resourceName;
  }

  get categoryId(): string {
    return this.props.categoryId;
  }

  get categoryLabel(): string {
    return this.props.categoryLabel;
  }

  get svgKey(): string {
    return this.props.svgKey;
  }

  get location(): string | null {
    return this.props.location;
  }
}
