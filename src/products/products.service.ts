import { Injectable, NotFoundException } from '@nestjs/common';
import { InsufficientStockException } from '../common/exceptions/domain.exceptions';
import { v4 as uuidv4 } from 'uuid';
import { Product } from './entities/product.entity';
import { ProductsRepository } from './products.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly repository: ProductsRepository) {}

  create(dto: CreateProductDto): Product {
    const product: Product = {
      id: uuidv4(),
      name: dto.name.trim(),
      description: dto.description?.trim() ?? '',
      price: dto.price,
      stock: dto.stock,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return this.repository.create(product);
  }

  findAll(): Product[] {
    return this.repository.findAll();
  }

  findOne(id: string): Product {
    const product = this.repository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  update(id: string, dto: UpdateProductDto): Product {
    this.findOne(id); // throws if not found
    const sanitized: Partial<Product> = { ...dto, updatedAt: new Date() };
    if (dto.name !== undefined) sanitized.name = dto.name.trim();
    if (dto.description !== undefined) sanitized.description = dto.description.trim();
    const updated = this.repository.update(id, sanitized);
    return updated!;
  }

  remove(id: string): void {
    this.findOne(id); // throws if not found
    this.repository.delete(id);
  }

  reserveStock(productId: string, quantity: number): void {
    const product = this.findOne(productId);
    if (product.stock < quantity) {
      throw new InsufficientStockException(product.name, quantity, product.stock);
    }
    this.repository.update(productId, { stock: product.stock - quantity });
  }

  releaseStock(productId: string, quantity: number): void {
    const product = this.repository.findById(productId);
    if (product) {
      this.repository.update(productId, { stock: product.stock + quantity });
    }
  }
}