import { Module } from '@nestjs/common';
import { OrdersInfrastructureModule } from './infrastructure/order.infrastucture.module';
import { OrdersController } from './api/orders.controller';
import { CreateOrderUseCase } from './application/create-order.usecase';
import { BullModule } from '@nestjs/bullmq';
import { EmailProcessor } from './infrastructure/queue/email.processor';

@Module({
  imports: [
    OrdersInfrastructureModule,
    BullModule.registerQueue({
      name: 'email-notification',
    }),
  ],
  controllers: [OrdersController],
  providers: [CreateOrderUseCase, EmailProcessor],
})
export class OrdersModule {}
