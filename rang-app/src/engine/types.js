export class RangError extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
