import { Module } from '@nestjs/common';
import { OrdersInfrastructureModule } from './infrastructure/order.infrastucture.module';
import { OrdersController } from './api/orders.controller';
import { CreateOrderUseCase } from './application/create-order.usecase';

@Module({
  imports: [OrdersInfrastructureModule],
  controllers: [OrdersController],
  providers: [CreateOrderUseCase],
})
export class OrdersModule {}
