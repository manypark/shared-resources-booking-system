import { describe, expect, it } from 'vitest';

import { ResourceId } from './resource-id.js';
import { ResourceName } from './resource-name.js';
import { ResourceLocation } from './resource-location.js';
import { RESOURCE_STATUS, ResourceStatus } from './resource-status.js';

describe('ResourceId', () => {
  it('creates a valid resource ID', () => {
    expect(ResourceId.create('resource-1').value).toBe('resource-1');
  });

  it('rejects an empty resource ID', () => {
    expect(() => ResourceId.create('  ')).toThrow();
  });

  it('compares two resource IDs', () => {
    expect(
      ResourceId.create('resource-1').equals(ResourceId.create('resource-1')),
    ).toBe(true);
  });
});

describe('ResourceName', () => {
  it('creates a resource name and trims whitespace', () => {
    expect(ResourceName.create(' Room A ').value).toBe('Room A');
  });

  it('rejects an empty resource name', () => {
    expect(() => ResourceName.create('  ')).toThrow();
  });
});

describe('ResourceLocation', () => {
  it('creates a resource location', () => {
    expect(ResourceLocation.create('Floor 2').value).toBe('Floor 2');
  });

  it('rejects an empty resource location', () => {
    expect(() => ResourceLocation.create('  ')).toThrow();
  });
});

describe('ResourceStatus', () => {
  it('creates each supported status', () => {
    expect(ResourceStatus.active().value).toBe(RESOURCE_STATUS.ACTIVE);
    expect(ResourceStatus.inactive().value).toBe(RESOURCE_STATUS.INACTIVE);
    expect(ResourceStatus.deleted().value).toBe(RESOURCE_STATUS.DELETED);
  });

  it('rejects an unsupported status', () => {
    expect(() => ResourceStatus.create('UNKNOWN')).toThrow();
  });

  it('identifies the current status', () => {
    expect(ResourceStatus.active().isActive()).toBe(true);
    expect(ResourceStatus.inactive().isInactive()).toBe(true);
    expect(ResourceStatus.deleted().isDeleted()).toBe(true);
  });
});
