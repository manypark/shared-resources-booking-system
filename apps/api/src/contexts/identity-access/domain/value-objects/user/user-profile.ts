export interface UserProfileProps {
  firstNames: string;
  lastNames: string;
  address: string;
  phone: string;
  departmentId: string;
}

export class InvalidUserProfileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidUserProfileError';
  }
}

export class UserProfile {
  private constructor(private readonly props: UserProfileProps) {}

  static create(props: UserProfileProps): UserProfile {
    const normalized = {
      firstNames: props.firstNames.trim(),
      lastNames: props.lastNames.trim(),
      address: props.address.trim(),
      phone: props.phone.trim(),
      departmentId: props.departmentId.trim(),
    };

    if (Object.values(normalized).some((value) => !value)) {
      throw new InvalidUserProfileError(
        'All user profile fields are required.',
      );
    }

    return new UserProfile(normalized);
  }

  get firstNames(): string {
    return this.props.firstNames;
  }

  get lastNames(): string {
    return this.props.lastNames;
  }

  get address(): string {
    return this.props.address;
  }

  get phone(): string {
    return this.props.phone;
  }

  get departmentId(): string {
    return this.props.departmentId;
  }

  equals(other: UserProfile): boolean {
    return (
      this.firstNames === other.firstNames &&
      this.lastNames === other.lastNames &&
      this.address === other.address &&
      this.phone === other.phone &&
      this.departmentId === other.departmentId
    );
  }
}
