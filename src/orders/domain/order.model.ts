import { randomUUID } from 'crypto';
import { OrderStatus } from './order-status.enum';
import { OrderItem } from './order-item.model';

export class Order {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public status: OrderStatus,
    public readonly totalAmount: number,
    public readonly items: OrderItem[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static createNew(userId: string, items: OrderItem[]): Order {
    const id = randomUUID();
    const total = items.reduce(
      (sum, item) => sum + item.priceAtPurchase * item.quantity,
      0,
    );
    return new Order(
      id,
      userId,
      OrderStatus.PENDING,
      total,
      items,
      new Date(),
      new Date(),
    );
  }

  complete() {
    if (this.status !== OrderStatus.PENDING) {
      throw new Error('Only pending orders can be completed');
    }
    this.status = OrderStatus.COMPLETED;
  }
}
