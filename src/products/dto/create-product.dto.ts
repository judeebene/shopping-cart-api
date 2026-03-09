import { IsString, IsNumber, IsOptional, IsPositive, IsInt, Min, MaxLength, IsNotEmpty, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'Laptop', description: 'Product name' })
  @IsString()
  @IsNotEmpty({ message: 'Product name cannot be empty' })
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ example: 'Gaming laptop with RTX 4080', description: 'Product description' })
  @IsString()
  @MaxLength(2000)
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 999.99, description: 'Product price (must be positive, max 999999.99)' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999.99)
  price: number;

  @ApiProperty({ example: 10, description: 'Available stock (must be >= 0)' })
  @IsInt()
  @Min(0)
  @Max(999999)
  stock: number;
}
