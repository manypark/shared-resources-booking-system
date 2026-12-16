import { describe, expect, it } from 'vitest';

import { UuidIdGenerator } from './uuid-id-generator.js';

describe('UuidIdGenerator', () => {
  it('should generate a valid UUID v4', () => {
    const generator = new UuidIdGenerator();

    const id = generator.generate();

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('should generate different identifiers', () => {
    const generator = new UuidIdGenerator();

    const firstId = generator.generate();
    const secondId = generator.generate();

    expect(firstId).not.toBe(secondId);
  });
});
