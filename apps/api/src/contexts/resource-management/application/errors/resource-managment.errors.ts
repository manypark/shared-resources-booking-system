export class ResourceManagementForbiddenError extends Error {
  constructor() {
    super('Only administrators can manage resources.');
    this.name = 'ResourceManagementForbiddenError';
  }
}

export class ResourceNotFoundError extends Error {
  constructor() {
    super('Resource was not found.');
    this.name = 'ResourceNotFoundError';
  }
}

export class ResourceCategoryNotFoundError extends Error {
  constructor() {
    super('Resource category was not found.');
    this.name = 'ResourceCategoryNotFoundError';
  }
}

export class ResourceLocationNotSupportedError extends Error {
  constructor() {
    super('This resource category does not support a location.');
    this.name = 'ResourceLocationNotSupportedError';
  }
}
