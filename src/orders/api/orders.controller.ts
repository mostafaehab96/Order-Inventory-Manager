import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { CreateOrderUseCase } from '../application/create-order.usecase';
import { CreateOrderDto } from './dtos/create-order.dto';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly createOrderUseCase: CreateOrderUseCase) {}

  @Post()
  async createOrder(
    @CurrentUser() user: { sub: string },
    @Body() dto: CreateOrderDto,
  ) {
    return this.createOrderUseCase.execute(user.sub, dto.items);
  }
}
