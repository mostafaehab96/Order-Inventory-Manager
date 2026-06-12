import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductEntity } from './persistance/product.entity';
import { ProductRepository } from './persistance/product.repository';
import { PRODUCT_REPOSITORY_TOKEN } from '../domain/product.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity])],
  providers: [
    {
      provide: PRODUCT_REPOSITORY_TOKEN,
      useClass: ProductRepository,
    },
  ],
  exports: [PRODUCT_REPOSITORY_TOKEN],
})
export class ProductsInfrastructureModule {}
