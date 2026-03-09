import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { InsufficientStockException } from '../common/exceptions/domain.exceptions';
import { ProductsService } from './products.service';
import { ProductsRepository } from './products.repository';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductsService, ProductsRepository],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  describe('create', () => {
    it('should create a product with generated id and timestamps', () => {
      const product = service.create({ name: 'Laptop', price: 999.99, stock: 10 });

      expect(product.id).toBeDefined();
      expect(product.name).toBe('Laptop');
      expect(product.price).toBe(999.99);
      expect(product.stock).toBe(10);
      expect(product.description).toBe('');
      expect(product.createdAt).toBeInstanceOf(Date);
    });

    it('should create a product with optional description', () => {
      const product = service.create({ name: 'Mouse', price: 29.99, stock: 50, description: 'Wireless mouse' });

      expect(product.description).toBe('Wireless mouse');
    });
  });

  describe('findAll', () => {
    it('should return empty array when no products', () => {
      expect(service.findAll()).toEqual([]);
    });

    it('should return all created products', () => {
      service.create({ name: 'A', price: 10, stock: 5 });
      service.create({ name: 'B', price: 20, stock: 3 });

      expect(service.findAll()).toHaveLength(2);
    });
  });

  describe('findOne', () => {
    it('should return a product by id', () => {
      const created = service.create({ name: 'Laptop', price: 999, stock: 10 });
      const found = service.findOne(created.id);

      expect(found.id).toBe(created.id);
    });

    it('should throw NotFoundException for unknown id', () => {
      expect(() => service.findOne('nonexistent')).toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update only provided fields', () => {
      const product = service.create({ name: 'Laptop', price: 999, stock: 10 });
      const updated = service.update(product.id, { price: 899 });

      expect(updated.price).toBe(899);
      expect(updated.name).toBe('Laptop');
      expect(updated.stock).toBe(10);
    });

    it('should throw NotFoundException for unknown id', () => {
      expect(() => service.update('nonexistent', { name: 'X' })).toThrow(NotFoundException);
    });
  });

  describe('reserveStock', () => {
    it('should decrement stock by requested quantity', () => {
      const product = service.create({ name: 'Laptop', price: 999, stock: 10 });
      service.reserveStock(product.id, 3);

      expect(service.findOne(product.id).stock).toBe(7);
    });

    it('should throw BadRequestException when insufficient stock', () => {
      const product = service.create({ name: 'Laptop', price: 999, stock: 2 });

      expect(() => service.reserveStock(product.id, 5)).toThrow(InsufficientStockException);
      expect(service.findOne(product.id).stock).toBe(2); // unchanged
    });

    it('should allow reserving exact remaining stock', () => {
      const product = service.create({ name: 'Laptop', price: 999, stock: 3 });
      service.reserveStock(product.id, 3);

      expect(service.findOne(product.id).stock).toBe(0);
    });
  });

  describe('remove', () => {
    it('should delete a product', () => {
      const product = service.create({ name: 'Laptop', price: 999, stock: 10 });
      service.remove(product.id);

      expect(() => service.findOne(product.id)).toThrow(NotFoundException);
      expect(service.findAll()).toHaveLength(0);
    });

    it('should throw NotFoundException for unknown id', () => {
      expect(() => service.remove('nonexistent')).toThrow(NotFoundException);
    });
  });

  describe('releaseStock', () => {
    it('should increment stock by released quantity', () => {
      const product = service.create({ name: 'Laptop', price: 999, stock: 5 });
      service.reserveStock(product.id, 3);
      service.releaseStock(product.id, 3);

      expect(service.findOne(product.id).stock).toBe(5);
    });

    it('should silently ignore release for nonexistent product', () => {
      expect(() => service.releaseStock('nonexistent', 5)).not.toThrow();
    });
  });
});