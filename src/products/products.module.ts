import { Module } from '@nestjs/common';
import { ProductsInfrastructureModule } from './infrastructure/products.infrastructure.module';
import { ProductsService } from './application/products.service';
import { ProductsController } from './api/products.controller';

@Module({
  imports: [ProductsInfrastructureModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
