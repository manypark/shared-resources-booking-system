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


export class SessionOwnershipMismatchError extends Error {
  constructor() {
    super('The session does not belong to the authenticated user.');
    this.name = 'SessionOwnershipMismatchError';
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super('User was not found.');
    this.name = 'UserNotFoundError';
  }
}