import { DomainException } from '../../common/exceptions/domain.exception';

export class ProductConflictException extends DomainException {
  readonly statusCode = 409;
  readonly errorType = 'Conflict';

  constructor(sku: string) {
    super(`Product with SKU ${sku} already exists`);
    this.name = 'ProductConflictException';
    this.statusCode = 409;
  }
}
