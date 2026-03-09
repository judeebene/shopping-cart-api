import { IsString, IsNumber, IsOptional, IsPositive, IsInt, Min, MaxLength, IsNotEmpty, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Updated Laptop' })
  @IsString()
  @IsNotEmpty({ message: 'Product name cannot be empty' })
  @MaxLength(200)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated description' })
  @IsString()
  @MaxLength(2000)
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 899.99 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999.99)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({ example: 15 })
  @IsInt()
  @Min(0)
  @Max(999999)
  @IsOptional()
  stock?: number;
}
