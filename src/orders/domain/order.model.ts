import { randomUUID } from 'crypto';
import { OrderStatus } from './order-status.enum';
import { OrderItem } from './order-item.model';

export interface OrderItemProperties {
  productId: string;
  quantity: number;
  priceAtPurchase: number | string;
}
export interface OrderProperties {
  id: string;
  userId: string;
  status: OrderStatus;
  totalAmount: number | string;
  items?: OrderItemProperties[];
  createdAt: Date;
  updatedAt: Date;
}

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

  static fromEntity(entity: OrderProperties): Order {
    const items = entity.items
      ? entity.items.map(
          (item: OrderItemProperties) =>
            new OrderItem(
              item.productId,
              item.quantity,
              typeof item.priceAtPurchase === 'string'
                ? parseFloat(item.priceAtPurchase)
                : item.priceAtPurchase,
            ),
        )
      : [];

    return new Order(
      entity.id,
      entity.userId,
      entity.status,
      typeof entity.totalAmount === 'string'
        ? parseFloat(entity.totalAmount)
        : entity.totalAmount,
      items,
      entity.createdAt,
      entity.updatedAt,
    );
  }
}
