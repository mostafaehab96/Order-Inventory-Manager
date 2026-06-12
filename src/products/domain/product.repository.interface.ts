import { Product } from './product.model';

export interface IProductRepository {
  findAll(
    skip?: number,
    limit?: number,
  ): Promise<{ items: Product[]; total: number }>;
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  delete(id: string): Promise<void>;
  save(product: Product): Promise<Product>;
}

export const PRODUCT_REPOSITORY_TOKEN = Symbol('IProductRepository');
