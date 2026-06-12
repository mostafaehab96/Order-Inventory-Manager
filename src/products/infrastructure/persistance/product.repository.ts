import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductEntity } from './product.entity';
import type { IProductRepository } from '../../domain/product.repository.interface';
import { Product } from '../../domain/product.model';

@Injectable()
export class ProductRepository implements IProductRepository {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly repository: Repository<ProductEntity>,
  ) {}

  async findAll(
    skip?: number,
    limit?: number,
  ): Promise<{ items: Product[]; total: number }> {
    const [entities, total] = await this.repository.findAndCount({
      skip,
      take: limit,
    });

    return {
      items: entities.map((entity) => Product.fromEntity(entity)),
      total,
    };
  }

  async findById(id: string): Promise<Product | null> {
    const product = await this.repository.findOneBy({ id });

    return product ? Product.fromEntity(product) : null;
  }

  async findBySku(sku: string): Promise<Product | null> {
    const entity = await this.repository.findOne({
      where: { sku },
      withDeleted: true,
    });
    return entity ? Product.fromEntity(entity) : null;
  }

  async delete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async save(product: Product): Promise<Product> {
    const entity = new ProductEntity();
    entity.id = product.id;
    entity.sku = product.sku;
    entity.name = product.name;
    entity.price = product.price;
    entity.stockQuantity = product.stockQuantity;
    await this.repository.save(entity);
    return Product.fromEntity(entity);
  }
}
