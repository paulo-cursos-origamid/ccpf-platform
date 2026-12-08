/** Encapsula a responsabilidade de Profile Email Already Exists Error dentro da aplicação. */
export class ProfileEmailAlreadyExistsError extends Error {
  constructor() {
    super('Email already registered');
    this.name = 'ProfileEmailAlreadyExistsError';
  }
}
