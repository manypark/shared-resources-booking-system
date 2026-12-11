export interface AuthenticatedActor {
  readonly userId: string;
  readonly sessionId: string;
  readonly role: 'USER' | 'ADMIN';
}
