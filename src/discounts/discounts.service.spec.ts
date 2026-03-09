import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { DiscountsRepository } from './discounts.repository';
import { DiscountType } from './entities/discount.entity';
import { CartItem } from '../carts/entities/cart.entity';

describe('DiscountsService', () => {
  let service: DiscountsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DiscountsService, DiscountsRepository],
    }).compile();

    service = module.get<DiscountsService>(DiscountsService);
  });

  describe('CRUD', () => {
    it('should create a discount with defaults', () => {
      const discount = service.create({
        name: 'Summer Sale',
        type: DiscountType.PERCENTAGE,
        rule: { percentage: 10 },
      });

      expect(discount.id).toBeDefined();
      expect(discount.active).toBe(true);
    });

    it('should list only active discounts', () => {
      service.create({ name: 'Active', type: DiscountType.PERCENTAGE, rule: { percentage: 10 } });
      const inactive = service.create({ name: 'Inactive', type: DiscountType.PERCENTAGE, rule: { percentage: 5 }, active: false });

      expect(service.findAll()).toHaveLength(1);
      expect(service.findAll()[0].name).toBe('Active');
    });

    it('should update a discount', () => {
      const discount = service.create({ name: 'Sale', type: DiscountType.PERCENTAGE, rule: { percentage: 10 } });
      const updated = service.update(discount.id, { active: false });

      expect(updated.active).toBe(false);
    });

    it('should throw NotFoundException for unknown id', () => {
      expect(() => service.findOne('nonexistent')).toThrow(NotFoundException);
    });
  });

  describe('Discount Engine — PERCENTAGE', () => {
    const items: CartItem[] = [
      { productId: 'p1', productName: 'Laptop', quantity: 1, unitPrice: 1000 },
      { productId: 'p2', productName: 'Mouse', quantity: 2, unitPrice: 50 },
    ];
    const subtotal = 1100; // 1000 + 100

    it('should apply percentage to a specific product', () => {
      service.create({
        name: '10% off Laptops',
        type: DiscountType.PERCENTAGE,
        rule: { percentage: 10, productId: 'p1' },
      });

      const applied = service.applyDiscounts(items, subtotal);

      expect(applied).toHaveLength(1);
      expect(applied[0].savings).toBe(100); // 10% of 1000
    });

    it('should apply percentage to entire cart when no productId', () => {
      service.create({
        name: '5% off everything',
        type: DiscountType.PERCENTAGE,
        rule: { percentage: 5 },
      });

      const applied = service.applyDiscounts(items, subtotal);

      expect(applied).toHaveLength(1);
      expect(applied[0].savings).toBe(55); // 5% of 1100
    });

    it('should return no savings if product not in cart', () => {
      service.create({
        name: '10% off Keyboards',
        type: DiscountType.PERCENTAGE,
        rule: { percentage: 10, productId: 'p-keyboard' },
      });

      const applied = service.applyDiscounts(items, subtotal);

      expect(applied).toHaveLength(0);
    });
  });

  describe('Discount Engine — BUY_X_GET_Y', () => {
    it('should give free items for full groups', () => {
      service.create({
        name: 'Buy 2 Get 1 Free',
        type: DiscountType.BUY_X_GET_Y,
        rule: { productId: 'p1', buyQuantity: 2, freeQuantity: 1 },
      });

      // 6 items: 2 full groups of 3, so 2 free items
      const items: CartItem[] = [
        { productId: 'p1', productName: 'Widget', quantity: 6, unitPrice: 30 },
      ];

      const applied = service.applyDiscounts(items, 180);

      expect(applied).toHaveLength(1);
      expect(applied[0].savings).toBe(60); // 2 free * $30
    });

    it('should give no free items if quantity below threshold', () => {
      service.create({
        name: 'Buy 2 Get 1 Free',
        type: DiscountType.BUY_X_GET_Y,
        rule: { productId: 'p1', buyQuantity: 2, freeQuantity: 1 },
      });

      const items: CartItem[] = [
        { productId: 'p1', productName: 'Widget', quantity: 2, unitPrice: 30 },
      ];

      const applied = service.applyDiscounts(items, 60);

      expect(applied).toHaveLength(0);
    });

    it('should handle partial groups correctly', () => {
      service.create({
        name: 'Buy 2 Get 1 Free',
        type: DiscountType.BUY_X_GET_Y,
        rule: { productId: 'p1', buyQuantity: 2, freeQuantity: 1 },
      });

      // 5 items: 1 full group of 3 (1 free), remaining 2 don't qualify
      const items: CartItem[] = [
        { productId: 'p1', productName: 'Widget', quantity: 5, unitPrice: 10 },
      ];

      const applied = service.applyDiscounts(items, 50);

      expect(applied).toHaveLength(1);
      expect(applied[0].savings).toBe(10); // 1 free * $10
    });

    it('should return no savings if product not in cart', () => {
      service.create({
        name: 'Buy 2 Get 1 Free',
        type: DiscountType.BUY_X_GET_Y,
        rule: { productId: 'p-other', buyQuantity: 2, freeQuantity: 1 },
      });

      const items: CartItem[] = [
        { productId: 'p1', productName: 'Widget', quantity: 6, unitPrice: 30 },
      ];

      const applied = service.applyDiscounts(items, 180);

      expect(applied).toHaveLength(0);
    });
  });

  describe('Discount Engine — FIXED_AMOUNT', () => {
    it('should apply flat discount when subtotal meets threshold', () => {
      service.create({
        name: '$50 off orders over $200',
        type: DiscountType.FIXED_AMOUNT,
        rule: { amount: 50, minimumCartTotal: 200 },
      });

      const items: CartItem[] = [
        { productId: 'p1', productName: 'Laptop', quantity: 1, unitPrice: 500 },
      ];

      const applied = service.applyDiscounts(items, 500);

      expect(applied).toHaveLength(1);
      expect(applied[0].savings).toBe(50);
    });

    it('should not apply when subtotal below threshold', () => {
      service.create({
        name: '$50 off orders over $200',
        type: DiscountType.FIXED_AMOUNT,
        rule: { amount: 50, minimumCartTotal: 200 },
      });

      const items: CartItem[] = [
        { productId: 'p1', productName: 'Mouse', quantity: 1, unitPrice: 30 },
      ];

      const applied = service.applyDiscounts(items, 30);

      expect(applied).toHaveLength(0);
    });

    it('should cap savings at subtotal to prevent negative total', () => {
      service.create({
        name: '$500 off orders over $10',
        type: DiscountType.FIXED_AMOUNT,
        rule: { amount: 500, minimumCartTotal: 10 },
      });

      const items: CartItem[] = [
        { productId: 'p1', productName: 'Pen', quantity: 1, unitPrice: 15 },
      ];

      const applied = service.applyDiscounts(items, 15);

      expect(applied).toHaveLength(1);
      expect(applied[0].savings).toBe(15); // capped at subtotal, not 500
    });
  });

  describe('Discount stacking', () => {
    it('should apply multiple qualifying discounts', () => {
      service.create({
        name: '10% off Laptops',
        type: DiscountType.PERCENTAGE,
        rule: { percentage: 10, productId: 'p1' },
      });
      service.create({
        name: '$20 off orders over $50',
        type: DiscountType.FIXED_AMOUNT,
        rule: { amount: 20, minimumCartTotal: 50 },
      });

      const items: CartItem[] = [
        { productId: 'p1', productName: 'Laptop', quantity: 1, unitPrice: 500 },
      ];

      const applied = service.applyDiscounts(items, 500);

      expect(applied).toHaveLength(2);
      expect(applied[0].savings).toBe(50);  // 10% of 500
      expect(applied[1].savings).toBe(20);  // flat $20
    });
  });
});