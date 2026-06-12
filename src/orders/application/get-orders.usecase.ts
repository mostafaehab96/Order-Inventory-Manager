import { Inject, Injectable } from '@nestjs/common';
import type {
  IOrderRepository,
  OrderFilter,
} from '../domain/order.repository.interface';
import { ORDER_REPOSITORY_TOKEN } from '../domain/order.repository.interface';
import { Order } from '../domain/order.model';

@Injectable()
export class GetOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_TOKEN)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(
    filter: OrderFilter,
    skip: number,
    limit: number,
  ): Promise<{ items: Order[]; total: number }> {
    return this.orderRepository.findAll(filter, skip, limit);
  }
}
