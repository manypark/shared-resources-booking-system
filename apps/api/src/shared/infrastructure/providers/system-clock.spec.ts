import { afterEach, describe, expect, it, vi } from 'vitest';

import { SystemClock } from './system-clock.js';

describe('SystemClock', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should return the current date and time', () => {
    const expectedDate = new Date('2026-12-17T15:30:00.000Z');

    vi.useFakeTimers();
    vi.setSystemTime(expectedDate);

    const clock = new SystemClock();

    expect(clock.now()).toEqual(expectedDate);
  });

  it('should return a Date instance', () => {
    const clock = new SystemClock();

    expect(clock.now()).toBeInstanceOf(Date);
  });
});
