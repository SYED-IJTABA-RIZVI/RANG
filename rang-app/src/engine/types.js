/**
 * Shared error type for the game engine.
 * Every rule violation (wrong phase, illegal card, bad bid...) throws a RangError
 * with a machine-readable `code` so the UI/store can react without parsing messages.
 */
export class RangError extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
