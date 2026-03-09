import { IsString, IsEnum, IsObject, IsOptional, IsBoolean, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DiscountType } from '../entities/discount.entity';

export class CreateDiscountDto {
  @ApiProperty({ example: '10% off Laptops', description: 'Discount name' })
  @IsString()
  @IsNotEmpty({ message: 'Discount name cannot be empty' })
  @MaxLength(200)
  name: string;

  @ApiProperty({ enum: DiscountType, example: DiscountType.PERCENTAGE, description: 'Discount type' })
  @IsEnum(DiscountType)
  type: DiscountType;

  @ApiProperty({
    example: { percentage: 10, productId: '550e8400-e29b-41d4-a716-446655440000' },
    description: 'Type-specific rule configuration. PERCENTAGE: { percentage, productId? }, BUY_X_GET_Y: { productId, buyQuantity, freeQuantity }, FIXED_AMOUNT: { amount, minimumCartTotal }',
  })
  @IsObject()
  rule: Record<string, unknown>;

  @ApiPropertyOptional({ example: true, description: 'Whether discount is active (default: true)' })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
