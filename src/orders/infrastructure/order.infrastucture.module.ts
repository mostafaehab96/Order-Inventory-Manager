import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderEntity } from './persistance/order.entity';
import { OrderItemEntity } from './persistance/order-item.entity';
import { OrderRepository } from './persistance/order.repository';
import { ORDER_REPOSITORY_TOKEN } from '../domain/order.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([OrderEntity, OrderItemEntity])],
  providers: [
    {
      provide: ORDER_REPOSITORY_TOKEN,
      useClass: OrderRepository,
    },
  ],
  exports: [ORDER_REPOSITORY_TOKEN],
})
export class OrdersInfrastructureModule {}
