import { describe, expect, it } from 'vitest';

import { Session } from './session.js';
import { UserId } from '../../value-objects/user/user-id.js';
import { SessionId } from '../../value-objects/session/session-id.js';

const createdAt = new Date('2026-12-10T08:00:00-06:00');

const createSession = (): Session =>
  Session.create({
    id: SessionId.create('session-1'),
    userId: UserId.create('user-1'),
    createdAt,
  });

describe('Session', () => {
  it('creates a session with initial activity equal to creation time', () => {
    const session = createSession();

    expect(session.createdAt).toEqual(createdAt);
    expect(session.lastActivityAt).toEqual(createdAt);
  });

  it('sets absolute expiration to eight hours after creation', () => {
    const session = createSession();

    expect(session.absoluteExpiresAt).toEqual(
      new Date('2026-12-10T16:00:00-06:00'),
    );
  });

  it('starts active and not revoked', () => {
    const session = createSession();

    expect(session.isActiveAt(new Date('2026-12-10T08:10:00-06:00'))).toBe(
      true,
    );
    expect(session.isRevoked).toBe(false);
    expect(session.revokedAt).toBeNull();
  });

  it('expires after 30 minutes of inactivity', () => {
    const session = createSession();

    expect(session.isActiveAt(new Date('2026-12-10T08:29:59-06:00'))).toBe(
      true,
    );
    expect(session.isActiveAt(new Date('2026-12-10T08:30:00-06:00'))).toBe(
      false,
    );
  });

  it('expires after eight hours even if activity continues', () => {
    const session = Session.restore({
      id: SessionId.create('session-1'),
      userId: UserId.create('user-1'),
      createdAt,
      lastActivityAt: new Date('2026-12-10T15:40:00-06:00'),
      absoluteExpiresAt: new Date('2026-12-10T16:00:00-06:00'),
      revokedAt: null,
    });

    session.recordActivity(new Date('2026-12-10T15:59:00-06:00'));

    expect(session.isActiveAt(new Date('2026-12-10T15:59:59-06:00'))).toBe(
      true,
    );

    expect(session.isActiveAt(new Date('2026-12-10T16:00:00-06:00'))).toBe(
      false,
    );
  });

  it('rejects restoration with an absolute expiration different from eight hours', () => {
    expect(() =>
      Session.restore({
        id: SessionId.create('session-1'),
        userId: UserId.create('user-1'),
        createdAt,
        lastActivityAt: new Date('2026-12-10T08:00:00-06:00'),
        absoluteExpiresAt: new Date('2026-12-10T17:00:00-06:00'),
        revokedAt: null,
      }),
    ).toThrow(/exactly eight hours/);
  });

  it('updates last activity and resets the idle timeout', () => {
    const session = createSession();
    const activityAt = new Date('2026-12-10T08:20:00-06:00');

    session.recordActivity(activityAt);

    expect(session.lastActivityAt).toEqual(activityAt);
    expect(session.isActiveAt(new Date('2026-12-10T08:49:59-06:00'))).toBe(
      true,
    );
    expect(session.isActiveAt(new Date('2026-12-10T08:50:00-06:00'))).toBe(
      false,
    );
  });

  it('rejects activity after the idle timeout', () => {
    const session = createSession();

    expect(() =>
      session.recordActivity(new Date('2026-12-10T08:30:00-06:00')),
    ).toThrow(/inactive or revoked session/);
  });

  it('rejects activity after absolute expiration', () => {
    const session = createSession();

    expect(() =>
      session.recordActivity(new Date('2026-12-10T16:00:00-06:00')),
    ).toThrow(/inactive or revoked session/);
  });

  it('rejects activity before the previous activity', () => {
    const session = createSession();

    session.recordActivity(new Date('2026-12-10T08:10:00-06:00'));

    expect(() =>
      session.recordActivity(new Date('2026-12-10T08:05:00-06:00')),
    ).toThrow(/cannot precede its previous activity/);
  });

  it('revokes an active session', () => {
    const session = createSession();
    const revokedAt = new Date('2026-12-10T08:10:00-06:00');

    session.revoke(revokedAt);

    expect(session.isRevoked).toBe(true);
    expect(session.revokedAt).toEqual(revokedAt);
    expect(session.isActiveAt(revokedAt)).toBe(false);
  });

  it('rejects revoking a session twice', () => {
    const session = createSession();

    session.revoke(new Date('2026-12-10T08:10:00-06:00'));

    expect(() => session.revoke(new Date('2026-12-10T08:15:00-06:00'))).toThrow(
      /already been revoked/,
    );
  });

  it('rejects activity after revocation', () => {
    const session = createSession();

    session.revoke(new Date('2026-12-10T08:10:00-06:00'));

    expect(() =>
      session.recordActivity(new Date('2026-12-10T08:15:00-06:00')),
    ).toThrow(/inactive or revoked session/);
  });

  it('rejects revocation before the last activity', () => {
    const session = createSession();

    session.recordActivity(new Date('2026-12-10T08:10:00-06:00'));

    expect(() => session.revoke(new Date('2026-12-10T08:05:00-06:00'))).toThrow(
      /cannot precede its last activity/,
    );
  });

  it('rejects an invalid creation date', () => {
    expect(() =>
      Session.create({
        id: SessionId.create('session-1'),
        userId: UserId.create('user-1'),
        createdAt: new Date('invalid'),
      }),
    ).toThrow(/creation date must be valid/);
  });

  it('restores a persisted session', () => {
    const lastActivityAt = new Date('2026-12-10T08:20:00-06:00');
    const absoluteExpiresAt = new Date('2026-12-10T16:00:00-06:00');

    const session = Session.restore({
      id: SessionId.create('session-1'),
      userId: UserId.create('user-1'),
      createdAt,
      lastActivityAt,
      absoluteExpiresAt,
      revokedAt: null,
    });

    expect(session.sessionId.value).toBe('session-1');
    expect(session.userId.value).toBe('user-1');
    expect(session.lastActivityAt).toEqual(lastActivityAt);
    expect(session.absoluteExpiresAt).toEqual(absoluteExpiresAt);
    expect(session.isRevoked).toBe(false);
  });

  it('restores a revoked session', () => {
    const revokedAt = new Date('2026-12-10T09:00:00-06:00');

    const session = Session.restore({
      id: SessionId.create('session-1'),
      userId: UserId.create('user-1'),
      createdAt,
      lastActivityAt: new Date('2026-12-10T08:30:00-06:00'),
      absoluteExpiresAt: new Date('2026-12-10T16:00:00-06:00'),
      revokedAt,
    });

    expect(session.isRevoked).toBe(true);
    expect(session.revokedAt).toEqual(revokedAt);
    expect(session.isActiveAt(new Date('2026-12-10T09:01:00-06:00'))).toBe(
      false,
    );
  });

  it('rejects restoration when last activity precedes creation', () => {
    expect(() =>
      Session.restore({
        id: SessionId.create('session-1'),
        userId: UserId.create('user-1'),
        createdAt,
        lastActivityAt: new Date('2026-12-10T07:59:00-06:00'),
        absoluteExpiresAt: new Date('2026-12-10T16:00:00-06:00'),
        revokedAt: null,
      }),
    ).toThrow(/cannot precede its creation date/);
  });

  it('rejects an invalid evaluation date', () => {
    const session = createSession();

    expect(() => session.isActiveAt(new Date('invalid'))).toThrow(
      /evaluation date must be valid/,
    );
  });
});
