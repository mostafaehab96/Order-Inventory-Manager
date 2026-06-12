import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  EntityManager,
  FindOptionsWhere,
  Between,
  MoreThanOrEqual,
  LessThanOrEqual,
} from 'typeorm';
import { OrderEntity } from './order.entity';
import { OrderItemEntity } from './order-item.entity';
import {
  IOrderRepository,
  OrderFilter,
} from '../../domain/order.repository.interface';
import { Order } from '../../domain/order.model';

@Injectable()
export class OrderRepository implements IOrderRepository {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly repo: Repository<OrderEntity>,
  ) {}

  async findById(id: string): Promise<Order | null> {
    const order = await this.repo.findOne({
      where: { id },
      relations: { items: true },
    });

    return order ? Order.fromEntity(order) : null;
  }

  async findAll(
    filter: OrderFilter,
    skip: number,
    limit: number,
  ): Promise<{ items: Order[]; total: number }> {
    const where: FindOptionsWhere<OrderEntity> = {};

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.startDate && filter.endDate) {
      where.createdAt = Between(filter.startDate, filter.endDate);
    } else if (filter.startDate) {
      where.createdAt = MoreThanOrEqual(filter.startDate);
    } else if (filter.endDate) {
      where.createdAt = LessThanOrEqual(filter.endDate);
    }

    if (filter.minAmount !== undefined) {
      where.totalAmount = MoreThanOrEqual(filter.minAmount);
    }

    const [entities, total] = await this.repo.findAndCount({
      where,
      relations: { items: true },
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      items: entities.map((entity) => Order.fromEntity(entity)),
      total,
    };
  }

  async save(order: Order, entityManager?: EntityManager): Promise<Order> {
    const manager = entityManager || this.repo.manager;

    const entity = new OrderEntity();
    entity.id = order.id;
    entity.userId = order.userId;
    entity.status = order.status;
    entity.totalAmount = order.totalAmount;
    entity.createdAt = order.createdAt;
    entity.updatedAt = order.updatedAt;

    entity.items = order.items.map((item) => {
      const itemEntity = new OrderItemEntity();
      itemEntity.productId = item.productId;
      itemEntity.quantity = item.quantity;
      itemEntity.priceAtPurchase = item.priceAtPurchase;
      return itemEntity;
    });

    await manager.save(OrderEntity, entity);
    return order;
  }
}
