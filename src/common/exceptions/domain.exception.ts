export abstract class DomainException extends Error {
  abstract readonly statusCode: number;
  abstract readonly errorType: string;
  protected constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}
