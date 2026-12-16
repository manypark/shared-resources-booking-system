import { describe, expect, it } from 'vitest';

import { Resource } from './resource.js';
import { ResourceId } from '../value-objects/resource-id.js';
import { ResourceName } from '../value-objects/resource-name.js';
import { RESOURCE_STATUS, ResourceStatus } from '../value-objects/resource-status.js';
import { ResourceLocation } from '../value-objects/resource-location.js';

const createResource = (): Resource =>
  Resource.create({
    id: ResourceId.create('resource-1'),
    name: ResourceName.create('Room A'),
    categoryId: 'rooms',
    location: ResourceLocation.create('Floor 2'),
    createdAt: new Date('2026-12-10T08:00:00-06:00'),
  });

describe('Resource', () => {
  it('creates a resource with ACTIVE status', () => {
    const resource = createResource();

    expect(resource.status.value).toBe(RESOURCE_STATUS.ACTIVE);
  });

  it('creates a resource without a location', () => {
    const resource = Resource.create({
      id: ResourceId.create('resource-2'),
      name: ResourceName.create('Car A'),
      categoryId: 'vehicles',
      createdAt: new Date('2026-12-10T08:00:00-06:00'),
    });

    expect(resource.location).toBeNull();
  });

  it('rejects an empty category ID', () => {
    expect(() =>
      Resource.create({
        id: ResourceId.create('resource-1'),
        name: ResourceName.create('Room A'),
        categoryId: '  ',
        createdAt: new Date('2026-12-10T08:00:00-06:00'),
      }),
    ).toThrow(/category ID cannot be empty/);
  });

  it('deactivates an active resource', () => {
    const resource = createResource();

    resource.deactivate(new Date('2026-12-10T09:00:00-06:00'));

    expect(resource.status.value).toBe(RESOURCE_STATUS.INACTIVE);
  });

  it('activates an inactive resource', () => {
    const resource = createResource();

    resource.deactivate(new Date('2026-12-10T09:00:00-06:00'));
    resource.activate(new Date('2026-12-10T10:00:00-06:00'));

    expect(resource.status.value).toBe(RESOURCE_STATUS.ACTIVE);
  });

  it('rejects activating an already active resource', () => {
    const resource = createResource();

    expect(() =>
      resource.activate(new Date('2026-12-10T09:00:00-06:00')),
    ).toThrow(/already active/);
  });

  it('rejects deactivating an already inactive resource', () => {
    const resource = createResource();

    resource.deactivate(new Date('2026-12-10T09:00:00-06:00'));

    expect(() =>
      resource.deactivate(new Date('2026-12-10T10:00:00-06:00')),
    ).toThrow(/already inactive/);
  });

  it('soft deletes an active resource', () => {
    const resource = createResource();
    const deletionDate = new Date('2026-12-10T09:00:00-06:00');

    resource.softDelete(deletionDate);

    expect(resource.status.value).toBe(RESOURCE_STATUS.DELETED);
    expect(resource.deletedAt).toEqual(deletionDate);
  });

  it('soft deletes an inactive resource', () => {
    const resource = createResource();

    resource.deactivate(new Date('2026-12-10T09:00:00-06:00'));
    resource.softDelete(new Date('2026-12-10T10:00:00-06:00'));

    expect(resource.status.value).toBe(RESOURCE_STATUS.DELETED);
  });

  it('rejects activating a deleted resource', () => {
    const resource = createResource();

    resource.softDelete(new Date('2026-12-10T09:00:00-06:00'));

    expect(() =>
      resource.activate(new Date('2026-12-10T10:00:00-06:00')),
    ).toThrow(/cannot be modified/);
  });

  it('rejects updating a deleted resource', () => {
    const resource = createResource();

    resource.softDelete(new Date('2026-12-10T09:00:00-06:00'));

    expect(() =>
      resource.updateDetails({
        name: ResourceName.create('Room B'),
        categoryId: 'rooms',
        location: ResourceLocation.create('Floor 3'),
        updatedAt: new Date('2026-12-10T10:00:00-06:00'),
      }),
    ).toThrow(/cannot be modified/);
  });

  it('updates resource details', () => {
    const resource = createResource();

    resource.updateDetails({
      name: ResourceName.create('Room B'),
      categoryId: 'meeting-rooms',
      location: ResourceLocation.create('Floor 3'),
      updatedAt: new Date('2026-12-10T09:00:00-06:00'),
    });

    expect(resource.name.value).toBe('Room B');
    expect(resource.categoryId).toBe('meeting-rooms');
    expect(resource.location?.value).toBe('Floor 3');
  });

  it('rejects an operation before the last update', () => {
    const resource = createResource();

    resource.deactivate(new Date('2026-12-10T10:00:00-06:00'));

    expect(() =>
      resource.activate(new Date('2026-12-10T09:00:00-06:00')),
    ).toThrow(/cannot precede its last update/);
  });

  it('updates the updatedAt timestamp after a state change', () => {
    const resource = createResource();
    const updatedAt = new Date('2026-12-10T09:00:00-06:00');

    resource.deactivate(updatedAt);

    expect(resource.updatedAt).toEqual(updatedAt);
  });

  it('restores an active resource', () => {
    const resource = Resource.restore({
      id: ResourceId.create('resource-1'),
      name: ResourceName.create('Room A'),
      categoryId: 'rooms',
      location: ResourceLocation.create('Floor 2'),
      status: ResourceStatus.active(),
      createdAt: new Date('2026-12-10T08:00:00-06:00'),
      updatedAt: new Date('2026-12-10T09:00:00-06:00'),
      deletedAt: null,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.ACTIVE);
    expect(resource.updatedAt).toEqual(
      new Date('2026-12-10T09:00:00-06:00'),
    );
  });

  it('restores an inactive resource', () => {
    const resource = Resource.restore({
      id: ResourceId.create('resource-1'),
      name: ResourceName.create('Room A'),
      categoryId: 'rooms',
      status: ResourceStatus.inactive(),
      createdAt: new Date('2026-12-10T08:00:00-06:00'),
      updatedAt: new Date('2026-12-10T09:00:00-06:00'),
      deletedAt: null,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.INACTIVE);
  });

  it('restores a deleted resource', () => {
    const deletionDate = new Date('2026-12-10T09:00:00-06:00');

    const resource = Resource.restore({
      id: ResourceId.create('resource-1'),
      name: ResourceName.create('Room A'),
      categoryId: 'rooms',
      status: ResourceStatus.deleted(),
      createdAt: new Date('2026-12-10T08:00:00-06:00'),
      updatedAt: deletionDate,
      deletedAt: deletionDate,
    });

    expect(resource.status.value).toBe(RESOURCE_STATUS.DELETED);
    expect(resource.deletedAt).toEqual(deletionDate);
  });

  it('rejects inconsistent deletion state', () => {
    expect(() =>
      Resource.restore({
        id: ResourceId.create('resource-1'),
        name: ResourceName.create('Room A'),
        categoryId: 'rooms',
        status: ResourceStatus.active(),
        createdAt: new Date('2026-12-10T08:00:00-06:00'),
        updatedAt: new Date('2026-12-10T09:00:00-06:00'),
        deletedAt: new Date('2026-12-10T09:00:00-06:00'),
      }),
    ).toThrow(/status and deletion date are inconsistent/);
  });
});
