import { IsString, IsEnum, IsObject, IsOptional, IsBoolean, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { DiscountType } from '../entities/discount.entity';

export class UpdateDiscountDto {
  @ApiPropertyOptional({ example: 'Updated discount name' })
  @IsString()
  @IsNotEmpty({ message: 'Discount name cannot be empty' })
  @MaxLength(200)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ enum: DiscountType })
  @IsEnum(DiscountType)
  @IsOptional()
  type?: DiscountType;

  @ApiPropertyOptional({ example: { percentage: 15 } })
  @IsObject()
  @IsOptional()
  rule?: Record<string, unknown>;

  @ApiPropertyOptional({ example: false, description: 'Set to false to deactivate' })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
