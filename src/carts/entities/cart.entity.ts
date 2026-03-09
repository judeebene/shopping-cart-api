import { ApiProperty } from '@nestjs/swagger';

export enum CartStatus {
  ACTIVE = 'ACTIVE',
  CHECKED_OUT = 'CHECKED_OUT',
  EXPIRED = 'EXPIRED',
}

export class CartItem {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  productId: string;

  @ApiProperty({ example: 'Gaming Laptop' })
  productName: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 999.99 })
  unitPrice: number;
}

export class Cart {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ type: [CartItem] })
  items: CartItem[];

  @ApiProperty({ enum: CartStatus, example: CartStatus.ACTIVE })
  status: CartStatus;

  @ApiProperty()
  lastActivityAt: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}