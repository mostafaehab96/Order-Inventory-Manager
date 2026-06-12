import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class UUIDParamDto {
  @ApiProperty({
    description: 'A valid UUID v4 identifier',
    example: 'a059b02a-9e13-433b-bc8b-fdfc6a382db0',
  })
  @IsUUID('4', { message: 'The provided ID must be a valid UUID v4' })
  id: string;
}
