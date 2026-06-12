import { ApiProperty } from '@nestjs/swagger';
import { Product } from '../../domain/product.model';

export class ProductResponseDto {
  @ApiProperty({ example: 'a059b02a-9e13-433b-bc8b-fdfc6a382db0' })
  id: string;

  @ApiProperty({ example: 'PROD-123' })
  sku: string;

  @ApiProperty({ example: 'Laptop Pro 16' })
  name: string;

  @ApiProperty({ example: 1299.99 })
  price: number;

  @ApiProperty({ example: 50 })
  stockQuantity: number;

  static fromDomain(product: Product): ProductResponseDto {
    const dto = new ProductResponseDto();
    dto.id = product.id;
    dto.sku = product.sku;
    dto.name = product.name;
    dto.price = product.price;
    dto.stockQuantity = product.stockQuantity;
    return dto;
  }
}
