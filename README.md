# Order & Inventory Management System

A production-ready Order and Product Management System built with **NestJS**, **TypeScript**, and **TypeORM**. It leverages **PostgreSQL** for persistent storage, **Redis** for rate limiting and request idempotency, and **BullMQ** for robust background processing of email notifications.

---

## Table of Contents

- [System Architecture](#system-architecture)
- [Setup & Installation](#setup--installation)
  - [Prerequisites](#prerequisites)
  - [Environment Configuration](#environment-configuration)
  - [Infrastructure Setup (Docker Compose)](#infrastructure-setup-docker-compose)
  - [Running the Application](#running-the-application)
  - [Testing](#testing)
- [Handling Race Conditions & Concurrency](#handling-race-conditions--concurrency)
  - [1. Database Concurrency (Stock Deduction)](#1-database-concurrency-stock-deduction)
  - [2. Request Idempotency](#2-request-idempotency)
- [Database Schema & Migrations](#database-schema--migrations)
  - [Entity-Relationship Diagram](#entity-relationship-diagram)
  - [Table Reference](#table-reference)
  - [Executing Migrations](#executing-migrations)
- [API Endpoints](#api-endpoints)

---

## System Architecture
I've designed this system with a modular architecture, adhering to the principles of **Clean Architecture**. The codebase is organized into distinct modules, each responsible for a specific domain of functionality. This promotes separation of concerns, maintainability, and scalability.:

- **Products Module**: Manages product creation, retrieval, updates, and soft-deletion.
- **Orders Module**: Handles order placement, ensuring atomic stock deductions and order record creation.
- **Authentication Module**: Provides user registration, login, and JWT-based authentication.
- **Common Module**: Contains common DTOs, exception and filter used across the application.
- **Config Module**: Centralizes application configuration management, loading environment variables and providing typed access to configuration values.
- **Users Module**: Manages user entities and related operations.


- **Explanation of Architectural Choices**:
The products and users modules used onion architecture, while orders module used clean architecture with more separation in the application layer,
although there is a direct coupling between application layer and infrastructure by using typeorm datasource and it can be enhanced but
for the sake of time and complexity I kept it simple and direct. The auth module uses a simple layered architecture but with some dependency inversion while users in just a module for users entity but it follow onion architecture as well
. The application also implements robust error handling, input validation, and comprehensive API documentation using Swagger.
```


---

## Setup & Installation

### Prerequisites

Ensure you have the following installed on your machine:
- **Node.js** (v18 or higher recommended)
- **npm** (v9 or higher)
- **Docker** and **Docker Compose**

### Environment Configuration

Create a `.env` file in the root directory of the project. You can copy the contents below:

```ini
# Application Setup
NODE_ENV=development
PORT=3000

# Database Configuration
# Use 'localhost' when running NestJS locally and PostgreSQL via Docker.
# Use 'db' if you are running NestJS inside a Docker container.
DB_HOST=localhost
DB_PORT=5433
DB_USER=postgres
DB_PASSWORD=3020
DB_NAME=inventory_db

# JWT Authentication Secrets
JWT_ACCESS_SECRET=access-secret-key
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_SECRET=refresh-secret-key
JWT_REFRESH_EXPIRATION=7d

# Redis Configuration
# Use 'localhost' for local development with Redis container on port 6379.
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Infrastructure Setup (Docker Compose)

The repository includes a `docker-compose.yml` file configuring the PostgreSQL database and the Redis cache server. 

To start the infrastructure services in the background, run:

```bash
docker compose up -d
```

This starts:
- **PostgreSQL 17** container named `inventory_db` mapped to local port **5433**.
- **Redis 7 (Alpine)** container named `order_cache` mapped to local port **6379**.

To verify the containers are running, execute:
```bash
docker compose ps
```

### Running the Application

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Start the Application in Development Mode (with hot-reload):**
   ```bash
   npm run start:dev
   ```

3. **Explore the API Documentation (Swagger):**
   Once the server is running, navigate to:
   [http://localhost:3000/api](http://localhost:3000/api)
   
   Here, you can view, test, and download the full Swagger OpenAPI spec.

### Testing

The project is equipped with both Unit and End-to-End (E2E) testing configurations,
but there are no unit tests written yet.

The e2e tests are should be running against test database but also for the sake of time it's running against the development database, so please be careful when running them as they will create and delete data.
- **Run Unit Tests:**
  ```bash
  npm run test
  ```
- **Run E2E Tests:**
  ```bash
  npm run test:e2e
  ```


---

## Handling Race Conditions & Concurrency

When multiple requests attempt to order the same product concurrently, a system can experience **race conditions** leading to:
- Negative stock levels.
- Over-allocation of inventory (overselling).
- Inconsistent order records.

This application implements two layers of protection: **Database Pessimistic Write Locking** and **HTTP Request Idempotency**.

### 1. Database Concurrency (Stock Deduction)

To ensure stock is deducted safely, the `CreateOrderUseCase` processes deductions inside a strict **Database Transaction** utilizing a **Pessimistic Write Lock (`SELECT FOR UPDATE`)**.

#### How it works:
1. When a client places an order, a database transaction is started.
2. For each ordered product, we fetch the row using `lock: { mode: 'pessimistic_write' }`.
3. PostgreSQL locks this product row. Any concurrent transaction attempting to read (with lock) or write to this row is blocked and queued until the current transaction commits or rolls back.
4. The system validates if `stockQuantity >= orderedQuantity`. If invalid, the transaction rolls back, releasing all locks.
5. If valid, the stock is deducted, the product is updated, the order record is saved, and the transaction commits, releasing the lock.

#### Code Snippet (`create-order.usecase.ts`):
```typescript
const order = await this.dataSource.transaction(async (entityManager) => {
  for (const item of itemsDto) {
    // Acquire a SELECT FOR UPDATE lock on the product row
    const product = await entityManager.findOne(ProductEntity, {
      where: { id: item.productId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!product) {
      throw new BadRequestException(`Product with ID ${item.productId} not found`);
    }

    if (product.stockQuantity < item.quantity) {
      throw new BadRequestException(`Insufficient stock for product ${product.name}`);
    }

    // Safely deduct stock
    product.stockQuantity -= item.quantity;
    await entityManager.save(product);
    
    orderItems.push(new OrderItem(product.id, item.quantity, product.price));
  }

  const newOrder = Order.createNew(userId, orderItems);
  newOrder.complete();

  await this.orderRepository.save(newOrder, entityManager);
  return newOrder;
});
```

---

### 2. Request Idempotency

To prevent duplicate orders when clients retry requests (due to network blips or double-clicking), the system implements an HTTP **Idempotency Key** mechanism via a NestJS interceptor (`IdempotencyInterceptor`) backed by Redis.

#### Flow of the Idempotency Interceptor:
1. The client must supply a unique UUID in the `Idempotency-Key` header.
2. The interceptor creates a unique Redis cache key: `idempotency:orders:${userId}:${idempotencyKey}`.
3. The interceptor executes an atomic Redis `SET` command with parameters `EX 3600 NX` (set-if-not-exists with 1-hour expiration):
   - **Case A: Lock Acquired.** The request is unique. The key is set to `"in_progress"`, and the request continues to the handler.
   - **Case B: Lock Denied & Value is `"in_progress"`.** A duplicate request is already being processed. The interceptor rejects the request with `409 Conflict`.
   - **Case C: Lock Denied & Value is a Saved Response.** The request was already completed. The interceptor intercepts the execution, parses the saved JSON, and immediately returns the cached response status and payload to the client without running the use-case again.
4. If execution succeeds, the interceptor saves the serialized response into Redis with a 24-hour expiration (`EX 86400`).
5. If the execution throws an error, the interceptor deletes the Redis key, allowing the client to safely retry.

---

## Database Schema & Migrations

### Entity-Relationship Diagram

The schema consists of four tables: `users`, `products`, `orders`, and `order_items`.

```mermaid
erDiagram
    users {
        uuid id PK
        varchar username UK
        varchar passwordHash
    }
    products {
        uuid id PK
        varchar sku UK
        varchar name
        decimal price
        int stockQuantity
        timestamp deletedAt
    }
    orders {
        uuid id PK
        uuid userId FK
        varchar status
        decimal totalAmount
        timestamp createdAt
        timestamp updatedAt
    }
    order_items {
        uuid id PK
        uuid orderId FK
        uuid productId FK
        int quantity
        decimal priceAtPurchase
    }

    users ||--o{ orders : "places"
    orders ||--|{ order_items : "contains"
    products ||--o{ order_items : "referenced by"
```

---

### Table Reference

#### 1. `users` Table
Stores registered users.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | Primary Key | Unique user identifier. |
| `username` | `varchar` | Unique, Not Null | Account username. |
| `passwordHash`| `varchar` | Not Null | Hashed password. |

#### 2. `products` Table
Manages item inventory and details. Supports soft-deletes via TypeORM.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | Primary Key | Unique product identifier. |
| `sku` | `varchar` | Unique, Not Null | Stock Keeping Unit code. |
| `name` | `varchar(200)`| Not Null | Product name. |
| `price` | `decimal(10,2)`| Not Null | Selling price of the item. |
| `stockQuantity`| `int` | Not Null | Available stock in inventory. |
| `deletedAt` | `timestamp` | Nullable | Soft deletion timestamp. |

#### 3. `orders` Table
Captures the header details of an order.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | Primary Key | Unique order identifier. |
| `userId` | `uuid` | Foreign Key -> `users.id` | User who placed the order. |
| `status` | `enum` | Default: `'pending'` | Current status: `'pending'`, `'completed'`, or `'cancelled'`. |
| `totalAmount` | `decimal(12,2)`| Not Null | Sum total cost of the order. |
| `createdAt` | `timestamp` | Default: `NOW()` | Timestamp with time zone of order creation. |
| `updatedAt` | `timestamp` | Default: `NOW()` | Timestamp with time zone of last update. |

#### 4. `order_items` Table
Contains the line items detailing products and purchase prices within each order.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | Primary Key | Unique item row ID. |
| `orderId` | `uuid` | Foreign Key -> `orders.id` | Cascades deletion if the parent order is deleted. |
| `productId` | `uuid` | Foreign Key -> `products.id`| The product being purchased. |
| `quantity` | `int` | Not Null | Amount purchased. |
| `priceAtPurchase`| `decimal(10,2)`| Not Null | Historical price at the exact moment of order completion. |


## API Endpoints

Below is a summary of the core endpoints exposed by the server. You can fully execute them in the [Swagger UI](http://localhost:3000/api).

### 1. Authentication (`/auth`)
* `POST /auth/register` - Registers a new user.
* `POST /auth/login` - Authenticates a user and returns an Access Token and Refresh Token.
* `POST /auth/refresh` - Requests a new access token using a valid refresh token.

### 2. Products (`/products`)
* `POST /products` *(Protected)* - Creates a new product.
* `GET /products` - Retrieves paginated list of products.
* `GET /products/:id` - Retrieves a single product by ID.
* `PATCH /products/:id` *(Protected)* - Updates product details.
* `DELETE /products/:id` - Performs soft delete on the product.

### 3. Orders (`/orders`)
* `POST /orders` *(Protected, Throttled, Idempotent)* - Submits an order. Requires `idempotency-key` header.
* `GET /orders` *(Protected)* - Retrieves a list of orders. Supports pagination, as well as filtering by status, date range, and minimum total amount.
