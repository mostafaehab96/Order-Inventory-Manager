import { DomainException } from '../../common/exceptions/domain.exception';

export class ProductNotFoundException extends DomainException {
  readonly statusCode = 404;
  readonly errorType = 'Not Found';

  constructor(productId: string) {
    super(`Product with ID ${productId} not found`);
    this.name = 'ProductNotFoundException';
  }
}
