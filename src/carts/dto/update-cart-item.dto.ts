import { IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCartItemDto {
  @ApiProperty({ example: 3, description: 'New quantity (0 removes the item)' })
  @IsInt()
  @Min(0)
  @Max(999)
  quantity: number;
}
