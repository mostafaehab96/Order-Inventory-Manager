import {
  Controller,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
  Get,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { CreateOrderUseCase } from '../application/create-order.usecase';
import { CreateOrderDto } from './dtos/create-order.dto';
import { ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { IdempotencyInterceptor } from './interceptors/idempotency.interceptor';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { GetOrdersQueryDto } from './dtos/get-orders-query.dto';
import {
  PaginatedResponseDto,
  PaginationMetaDto,
} from '../../common/dto/pagination.dto';
import { GetOrdersUseCase } from '../application/get-orders.usecase';
import { Order } from '../domain/order.model';

@Controller('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly createOrderUseCase: CreateOrderUseCase,
    private readonly getOrdersUseCase: GetOrdersUseCase,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseInterceptors(IdempotencyInterceptor)
  @UseGuards(ThrottlerGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description:
      'A unique UUID string to identify this specific request and prevent duplicate order submissions',
    required: true,
  })
  @Post()
  async createOrder(
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateOrderDto,
  ) {
    return this.createOrderUseCase.execute(user.sub, dto.items);
  }

  @Get()
  async getOrders(
    @Query() query: GetOrdersQueryDto,
  ): Promise<PaginatedResponseDto<Order>> {
    const {
      page = 1,
      limit = 10,
      skip,
      status,
      startDate,
      endDate,
      minAmount,
    } = query;
    const { items, total } = await this.getOrdersUseCase.execute(
      { status, startDate, endDate, minAmount },
      skip,
      limit,
    );
    const meta = new PaginationMetaDto(page, limit, total);
    return new PaginatedResponseDto(items, meta);
  }
}
