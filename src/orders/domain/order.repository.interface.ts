import { Order } from './order.model';
import { OrderStatus } from './order-status.enum';

export interface OrderFilter {
  status?: OrderStatus;
  startDate?: Date;
  endDate?: Date;
  minAmount?: number;
}

export interface IOrderRepository {
  save(order: Order, entityManager?: any): Promise<Order>;
  findById(id: string): Promise<Order | null>;
  findAll(
    filter: OrderFilter,
    skip: number,
    limit: number,
  ): Promise<{ items: Order[]; total: number }>;
}

export const ORDER_REPOSITORY_TOKEN = Symbol('IOrderRepository');
