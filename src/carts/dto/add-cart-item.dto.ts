import { IsUUID, IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddCartItemDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', description: 'Product UUID to add' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 2, description: 'Quantity to add (must be >= 1)' })
  @IsInt()
  @Min(1)
  @Max(999)
  quantity: number;
}
