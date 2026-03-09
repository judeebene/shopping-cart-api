import { ApiProperty } from '@nestjs/swagger';

export enum DiscountType {
  PERCENTAGE = 'PERCENTAGE',
  BUY_X_GET_Y = 'BUY_X_GET_Y',
  FIXED_AMOUNT = 'FIXED_AMOUNT',
}

export class Discount {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '10% off Laptops' })
  name: string;

  @ApiProperty({ enum: DiscountType, example: DiscountType.PERCENTAGE })
  type: DiscountType;

  @ApiProperty({ example: { percentage: 10, productId: '550e8400-e29b-41d4-a716-446655440000' } })
  rule: PercentageRule | BuyXGetYRule | FixedAmountRule;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export interface PercentageRule {
  percentage: number;
  productId?: string; // if undefined, applies to entire cart
}

export interface BuyXGetYRule {
  productId: string;
  buyQuantity: number;
  freeQuantity: number;
}

export interface FixedAmountRule {
  amount: number;
  minimumCartTotal: number;
}