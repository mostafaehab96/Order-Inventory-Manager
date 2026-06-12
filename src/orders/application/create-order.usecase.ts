import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Order } from '../domain/order.model';
import { OrderItem } from '../domain/order-item.model';
import { ProductEntity } from '../../products/infrastructure/persistance/product.entity';
import type { IOrderRepository } from '../domain/order.repository.interface';
import { ORDER_REPOSITORY_TOKEN } from '../domain/order.repository.interface';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class CreateOrderUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ORDER_REPOSITORY_TOKEN)
    private readonly orderRepository: IOrderRepository,
    @InjectQueue('email-notification')
    private readonly emailQueue: Queue,
  ) {}

  async execute(
    userId: string,
    itemsDto: { productId: string; quantity: number }[],
  ): Promise<Order> {
    const order = await this.dataSource.transaction(async (entityManager) => {
      const orderItems: OrderItem[] = [];

      for (const item of itemsDto) {
        const product = await entityManager.findOne(ProductEntity, {
          where: { id: item.productId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!product) {
          throw new BadRequestException(
            `Product with ID ${item.productId} not found`,
          );
        }

        if (product.stockQuantity < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for product ${product.name}`,
          );
        }

        product.stockQuantity -= item.quantity;
        await entityManager.save(product);

        orderItems.push(
          new OrderItem(product.id, item.quantity, product.price),
        );
      }

      const newOrder = Order.createNew(userId, orderItems);
      newOrder.complete();

      await this.orderRepository.save(newOrder, entityManager);
      return newOrder;
    });

    await this.emailQueue.add(
      'send-confirmation',
      { orderId: order.id, userEmail: 'user@example.com' },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    );
    return order;
  }
}
