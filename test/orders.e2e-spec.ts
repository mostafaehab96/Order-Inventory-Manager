import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { randomUUID } from 'crypto';
import { DomainExceptionFilter } from '../src/common/filters/domain-exception.filter';
import { DatabaseExceptionFilter } from '../src/common/filters/database-exception.filter';

describe('Orders System (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    app.useGlobalFilters(
      new DomainExceptionFilter(),
      new DatabaseExceptionFilter(),
    );

    await app.init();
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE "order_items" CASCADE');
    await dataSource.query('TRUNCATE TABLE "orders" CASCADE');
    await dataSource.query('TRUNCATE TABLE "products" CASCADE');
    await dataSource.query('TRUNCATE TABLE "users" CASCADE');
  });

  afterAll(async () => {
    await app.close();
  });

  it('should register a user, create a product, place an order, and verify stock deduction and idempotency', async () => {
    const username = `e2e_user_${Date.now()}`;
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username, password: 'password123' })
      .expect(201);

    const registerBody = registerResponse.body as { accessToken: string };
    expect(registerBody).toHaveProperty('accessToken');
    const token = registerBody.accessToken;

    const sku = `SKU-${Date.now()}`;
    const productResponse = await request(app.getHttpServer())
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        sku,
        name: 'Test Gaming Laptop',
        price: 1200.0,
        stockQuantity: 15,
      })
      .expect(201);

    const productBody = productResponse.body as {
      id: string;
      stockQuantity: number;
    };
    expect(productBody).toHaveProperty('id');
    const productId = productBody.id;
    expect(productBody.stockQuantity).toBe(15);

    const idempotencyKey = randomUUID();
    const orderPayload = {
      items: [{ productId, quantity: 3 }],
    };

    const orderResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${token}`)
      .set('idempotency-key', idempotencyKey)
      .send(orderPayload)
      .expect(201);

    const orderBody = orderResponse.body as {
      id: string;
      status: string;
      totalAmount: number;
      items: { productId: string; quantity: number }[];
    };
    expect(orderBody).toHaveProperty('id');
    const orderId = orderBody.id;
    expect(orderBody.status).toBe('completed');
    expect(Number(orderBody.totalAmount)).toBe(3600.0);
    expect(orderBody.items).toHaveLength(1);
    expect(orderBody.items[0].productId).toBe(productId);
    expect(orderBody.items[0].quantity).toBe(3);

    const idempotentResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${token}`)
      .set('idempotency-key', idempotencyKey)
      .send(orderPayload)
      .expect(201);

    const idempotentBody = idempotentResponse.body as { id: string };
    expect(idempotentBody.id).toBe(orderId);

    const getProductResponse = await request(app.getHttpServer())
      .get(`/products/${productId}`)
      .expect(200);

    const getProductBody = getProductResponse.body as { stockQuantity: number };
    expect(getProductBody.stockQuantity).toBe(12);

    const getOrdersResponse = await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    interface OrderRecord {
      id: string;
      status: string;
      totalAmount: number;
    }
    const getOrdersBody = getOrdersResponse.body as { data: OrderRecord[] };
    expect(getOrdersBody).toHaveProperty('data');
    expect(getOrdersBody.data.length).toBeGreaterThanOrEqual(1);
    const orderFetched = getOrdersBody.data.find((o) => o.id === orderId);
    expect(orderFetched).toBeDefined();
    expect(orderFetched!.status).toBe('completed');
    expect(Number(orderFetched!.totalAmount)).toBe(3600.0);
  });
});
