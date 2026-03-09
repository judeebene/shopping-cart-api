import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException, HttpException } from '@nestjs/common';
import { CartExpiredException, CartCheckedOutException, InsufficientStockException } from '../common/exceptions/domain.exceptions';
import { CartsService } from './carts.service';
import { CartsRepository } from './carts.repository';
import { CartStatus } from './entities/cart.entity';
import { ProductsService } from '../products/products.service';
import { ProductsRepository } from '../products/products.repository';
import { DiscountsService } from '../discounts/discounts.service';
import { DiscountsRepository } from '../discounts/discounts.repository';

describe('CartsService', () => {
  let cartsService: CartsService;
  let productsService: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartsService,
        CartsRepository,
        ProductsService,
        ProductsRepository,
        DiscountsService,
        DiscountsRepository,
      ],
    }).compile();

    cartsService = module.get<CartsService>(CartsService);
    productsService = module.get<ProductsService>(ProductsService);
  });

  afterEach(() => {
    cartsService.onModuleDestroy();
  });

  function createProduct(name: string, price: number, stock: number) {
    return productsService.create({ name, price, stock });
  }

  describe('create', () => {
    it('should create an empty active cart', () => {
      const cart = cartsService.create();

      expect(cart.id).toBeDefined();
      expect(cart.items).toEqual([]);
      expect(cart.status).toBe(CartStatus.ACTIVE);
    });
  });

  describe('addItem', () => {
    it('should add an item and reserve stock', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();

      const details = cartsService.addItem(cart.id, { productId: product.id, quantity: 2 });

      expect(details.items).toHaveLength(1);
      expect(details.items[0].quantity).toBe(2);
      expect(details.subtotal).toBe(1998);
      expect(productsService.findOne(product.id).stock).toBe(8);
    });

    it('should increment quantity when adding same product again', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();

      cartsService.addItem(cart.id, { productId: product.id, quantity: 2 });
      const details = cartsService.addItem(cart.id, { productId: product.id, quantity: 3 });

      expect(details.items).toHaveLength(1);
      expect(details.items[0].quantity).toBe(5);
      expect(productsService.findOne(product.id).stock).toBe(5);
    });

    it('should throw when insufficient stock', () => {
      const product = createProduct('Laptop', 999, 2);
      const cart = cartsService.create();

      expect(() =>
        cartsService.addItem(cart.id, { productId: product.id, quantity: 5 }),
      ).toThrow(InsufficientStockException);
    });

    it('should throw for nonexistent cart', () => {
      const product = createProduct('Laptop', 999, 10);

      expect(() =>
        cartsService.addItem('nonexistent', { productId: product.id, quantity: 1 }),
      ).toThrow(NotFoundException);
    });

    it('should throw for nonexistent product', () => {
      const cart = cartsService.create();

      expect(() =>
        cartsService.addItem(cart.id, { productId: 'nonexistent', quantity: 1 }),
      ).toThrow(NotFoundException);
    });
  });

  describe('updateItem', () => {
    it('should increase quantity and reserve more stock', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 2 });

      const details = cartsService.updateItem(cart.id, product.id, { quantity: 5 });

      expect(details.items[0].quantity).toBe(5);
      expect(productsService.findOne(product.id).stock).toBe(5);
    });

    it('should decrease quantity and release stock', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 5 });

      const details = cartsService.updateItem(cart.id, product.id, { quantity: 2 });

      expect(details.items[0].quantity).toBe(2);
      expect(productsService.findOne(product.id).stock).toBe(8);
    });

    it('should remove item when quantity set to 0', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 3 });

      const details = cartsService.updateItem(cart.id, product.id, { quantity: 0 });

      expect(details.items).toHaveLength(0);
      expect(productsService.findOne(product.id).stock).toBe(10);
    });

    it('should throw for item not in cart', () => {
      const cart = cartsService.create();

      expect(() =>
        cartsService.updateItem(cart.id, 'nonexistent', { quantity: 1 }),
      ).toThrow(NotFoundException);
    });
  });

  describe('removeItem', () => {
    it('should remove item and release stock', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 4 });

      const details = cartsService.removeItem(cart.id, product.id);

      expect(details.items).toHaveLength(0);
      expect(productsService.findOne(product.id).stock).toBe(10);
    });

    it('should throw for item not in cart', () => {
      const cart = cartsService.create();

      expect(() => cartsService.removeItem(cart.id, 'nonexistent')).toThrow(NotFoundException);
    });
  });

  describe('checkout', () => {
    it('should checkout successfully and mark cart as CHECKED_OUT', () => {
      const product = createProduct('Laptop', 500, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 2 });

      const summary = cartsService.checkout(cart.id);

      expect(summary.subtotal).toBe(1000);
      expect(summary.total).toBe(1000);
      expect(summary.checkedOutAt).toBeInstanceOf(Date);
      // Stock remains at 8 (was reserved at add time)
      expect(productsService.findOne(product.id).stock).toBe(8);
    });

    it('should throw when checking out empty cart', () => {
      const cart = cartsService.create();

      expect(() => cartsService.checkout(cart.id)).toThrow(BadRequestException);
    });

    it('should throw when checking out already checked-out cart', () => {
      const product = createProduct('Laptop', 500, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 1 });
      cartsService.checkout(cart.id);

      expect(() => cartsService.checkout(cart.id)).toThrow(CartCheckedOutException);
    });

    it('should apply discounts at checkout', () => {
      const discountsService = cartsService['discountsService'];
      const product = createProduct('Laptop', 500, 10);

      discountsService.create({
        name: '10% off',
        type: 'PERCENTAGE' as any,
        rule: { percentage: 10, productId: product.id },
      });

      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 2 });

      const summary = cartsService.checkout(cart.id);

      expect(summary.subtotal).toBe(1000);
      expect(summary.totalDiscount).toBe(100);
      expect(summary.total).toBe(900);
      expect(summary.discounts).toHaveLength(1);
    });
  });

  describe('concurrent carts', () => {
    it('should allow two carts to reserve stock independently', () => {
      const product = createProduct('Laptop', 999, 5);

      const cart1 = cartsService.create();
      const cart2 = cartsService.create();

      cartsService.addItem(cart1.id, { productId: product.id, quantity: 3 });
      cartsService.addItem(cart2.id, { productId: product.id, quantity: 2 });

      expect(productsService.findOne(product.id).stock).toBe(0);
    });

    it('should block second cart when stock exhausted by first', () => {
      const product = createProduct('Laptop', 999, 3);

      const cart1 = cartsService.create();
      const cart2 = cartsService.create();

      cartsService.addItem(cart1.id, { productId: product.id, quantity: 2 });

      expect(() =>
        cartsService.addItem(cart2.id, { productId: product.id, quantity: 2 }),
      ).toThrow(InsufficientStockException);

      // First cart's reservation intact
      expect(productsService.findOne(product.id).stock).toBe(1);
    });
  });

  describe('cart expiry', () => {
    it('should expire cart after inactivity and release stock', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 3 });

      expect(productsService.findOne(product.id).stock).toBe(7);

      // Simulate 2+ minutes of inactivity by backdating lastActivityAt
      const rawCart = cartsService['repository'].findById(cart.id)!;
      rawCart.lastActivityAt = new Date(Date.now() - 3 * 60 * 1000);

      // Next access triggers lazy expiry
      expect(() => cartsService.getDetails(cart.id)).toThrow(CartExpiredException);

      // Stock released
      expect(productsService.findOne(product.id).stock).toBe(10);
    });

    it('should not expire cart that has recent activity', () => {
      const product = createProduct('Laptop', 999, 10);
      const cart = cartsService.create();
      cartsService.addItem(cart.id, { productId: product.id, quantity: 2 });

      const details = cartsService.getDetails(cart.id);

      expect(details.status).toBe(CartStatus.ACTIVE);
      expect(details.items).toHaveLength(1);
    });
  });
});