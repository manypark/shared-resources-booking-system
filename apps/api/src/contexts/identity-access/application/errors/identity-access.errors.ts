export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super('Email address is already registered.');
    this.name = 'EmailAlreadyRegisteredError';
  }
}

export class DepartmentNotFoundError extends Error {
  constructor() {
    super('Department was not found.');
    this.name = 'DepartmentNotFoundError';
  }
}

export class InvalidRegistrationPasswordError extends Error {
  constructor() {
    super('Password cannot be empty.');
    this.name = 'InvalidRegistrationPasswordError';
  }
}
