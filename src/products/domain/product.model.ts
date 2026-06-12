import { randomUUID } from 'node:crypto';

export interface ProductProperties {
  id: string;
  sku: string;
  name: string;
  price: number;
  stockQuantity: number;
}

export class Product {
  constructor(
    public readonly id: string,
    public readonly sku: string,
    public readonly name: string,
    public price: number,
    public stockQuantity: number,
  ) {}

  static createNew(
    sku: string,
    name: string,
    price: number,
    stockQuantity: number,
  ): Product {
    const id = randomUUID();
    return new Product(id, sku, name, price, stockQuantity);
  }

  public updateDetails(updateData: Partial<Omit<Product, 'id'>>) {
    if (updateData.price !== undefined) {
      if (updateData.price < 0) {
        throw new Error('Price cannot be negative');
      }
      this.price = updateData.price;
    }
    if (updateData.stockQuantity !== undefined) {
      if (updateData.stockQuantity < 0) {
        throw new Error('Stock quantity cannot be negative');
      }
      this.stockQuantity = updateData.stockQuantity;
    }
  }

  static fromEntity(entity: ProductProperties): Product {
    return new Product(
      entity.id,
      entity.sku,
      entity.name,
      entity.price,
      entity.stockQuantity,
    );
  }
}
