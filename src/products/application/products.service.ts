import { PRODUCT_REPOSITORY_TOKEN } from '../domain/product.repository.interface';
import type { IProductRepository } from '../domain/product.repository.interface';
import { Product } from '../domain/product.model';
import { Inject, Injectable } from '@nestjs/common';
import type { CreateProductCommand } from '../domain/create-product.command';
import { UpdateProductCommand } from '../domain/update-product.command';
import { ProductNotFoundException } from '../domain/product-not-found.exception';
import { ProductConflictException } from '../domain/product-conflict.exception';

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCT_REPOSITORY_TOKEN)
    private readonly productRepository: IProductRepository,
  ) {}
  async create(command: CreateProductCommand): Promise<Product> {
    const product = Product.createNew(
      command.sku,
      command.name,
      command.price,
      command.stockQuantity,
    );
    const existingProduct = await this.productRepository.findBySku(command.sku);
    if (existingProduct) {
      throw new ProductConflictException(existingProduct.sku);
    }
    await this.productRepository.save(product);
    return product;
  }

  findAll(
    skip?: number,
    limit?: number,
  ): Promise<{ items: Product[]; total: number }> {
    return this.productRepository.findAll(skip, limit);
  }

  async findOne(id: string): Promise<Product | null> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new ProductNotFoundException(id);
    }
    return product;
  }

  async update(id: string, command: UpdateProductCommand) {
    const product = await this.findOne(id);
    product?.updateDetails(command);
    await this.productRepository.save(product!);
    return product;
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.productRepository.delete(id);
  }
}
