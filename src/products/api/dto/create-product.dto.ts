import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({
    description: 'The unique stock keeping unit (SKU) code',
    example: 'PROD-123',
  })
  @IsString()
  sku: string;
  @ApiProperty({
    description: 'The name of the product',
    example: 'Laptop Pro 16',
  })
  @IsString()
  name: string;
  @ApiProperty({
    description: 'The unit price of the product',
    example: 1299.99,
  })
  @IsNumber()
  price: number;
  @ApiProperty({ description: 'Available stock quantity', example: 50 })
  @IsNumber()
  stockQuantity: number;
}
