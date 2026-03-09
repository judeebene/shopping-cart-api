import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { ResponseInterceptor } from './../src/common/interceptors/response.interceptor';
import { GlobalExceptionFilter } from './../src/common/filters/http-exception.filter';
import { CartsRepository } from './../src/carts/carts.repository';

describe('Shopping Cart API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // --- Response structure ---

  describe('Response Structure', () => {
    it('should wrap success responses in { success, data, timestamp }', async () => {
      const res = await request(app.getHttpServer())
        .get('/products')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.timestamp).toBeDefined();
    });

    it('should wrap error responses in { success, statusCode, error, message, timestamp }', async () => {
      const res = await request(app.getHttpServer())
        .get('/products/nonexistent')
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(404);
      expect(res.body.error).toBeDefined();
      expect(res.body.message).toBeDefined();
      expect(res.body.timestamp).toBeDefined();
    });
  });

  // --- Products API ---

  describe('Products API', () => {
    let productId: string;

    it('POST /products — should create a product', () => {
      return request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Laptop', price: 999.99, stock: 10 })
        .expect(201)
        .expect((res) => {
          expect(res.body.data.id).toBeDefined();
          expect(res.body.data.name).toBe('Laptop');
          expect(res.body.data.stock).toBe(10);
          productId = res.body.data.id;
        });
    });

    it('GET /products — should list products', () => {
      return request(app.getHttpServer())
        .get('/products')
        .expect(200)
        .expect((res) => {
          expect(res.body.data.length).toBeGreaterThanOrEqual(1);
        });
    });

    it('GET /products/:id — should return product details', () => {
      return request(app.getHttpServer())
        .get(`/products/${productId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.data.name).toBe('Laptop');
        });
    });

    it('PATCH /products/:id — should update product', () => {
      return request(app.getHttpServer())
        .patch(`/products/${productId}`)
        .send({ price: 899.99 })
        .expect(200)
        .expect((res) => {
          expect(res.body.data.price).toBe(899.99);
          expect(res.body.data.name).toBe('Laptop');
        });
    });

    it('GET /products/nonexistent — should return 404', () => {
      return request(app.getHttpServer())
        .get('/products/nonexistent')
        .expect(404)
        .expect((res) => {
          expect(res.body.success).toBe(false);
        });
    });

    it('POST /products — should reject invalid data', () => {
      return request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Bad', price: -10, stock: -5 })
        .expect(400)
        .expect((res) => {
          expect(res.body.success).toBe(false);
        });
    });

    it('DELETE /products/:id — should remove product', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'ToDelete', price: 5, stock: 1 });

      await request(app.getHttpServer())
        .delete(`/products/${createRes.body.data.id}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/products/${createRes.body.data.id}`)
        .expect(404);
    });

    it('DELETE /products/nonexistent — should return 404', () => {
      return request(app.getHttpServer())
        .delete('/products/nonexistent')
        .expect(404);
    });
  });

  // --- Discounts API ---

  describe('Discounts API', () => {
    let discountId: string;

    it('POST /discounts — should create a discount', () => {
      return request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: '10% off everything',
          type: 'PERCENTAGE',
          rule: { percentage: 10 },
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.data.id).toBeDefined();
          expect(res.body.data.active).toBe(true);
          discountId = res.body.data.id;
        });
    });

    it('GET /discounts — should list active discounts', () => {
      return request(app.getHttpServer())
        .get('/discounts')
        .expect(200)
        .expect((res) => {
          expect(res.body.data.length).toBeGreaterThanOrEqual(1);
        });
    });

    it('PATCH /discounts/:id — should deactivate a discount', () => {
      return request(app.getHttpServer())
        .patch(`/discounts/${discountId}`)
        .send({ active: false })
        .expect(200)
        .expect((res) => {
          expect(res.body.data.active).toBe(false);
        });
    });
  });

  // --- Full Shopping Flow ---

  describe('Full Shopping Flow', () => {
    let laptopId: string;
    let mouseId: string;
    let cartId: string;

    beforeAll(async () => {
      const laptopRes = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Gaming Laptop', price: 1500, stock: 5 });
      laptopId = laptopRes.body.data.id;

      const mouseRes = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Gaming Mouse', price: 60, stock: 20 });
      mouseId = mouseRes.body.data.id;

      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: '10% off Gaming Laptop',
          type: 'PERCENTAGE',
          rule: { percentage: 10, productId: laptopId },
        });

      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Buy 2 Get 1 Free Mouse',
          type: 'BUY_X_GET_Y',
          rule: { productId: mouseId, buyQuantity: 2, freeQuantity: 1 },
        });

      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: '$100 off orders over $1000',
          type: 'FIXED_AMOUNT',
          rule: { amount: 100, minimumCartTotal: 1000 },
        });
    });

    it('should create a cart', async () => {
      const res = await request(app.getHttpServer())
        .post('/carts')
        .expect(201);

      cartId = res.body.data.id;
      expect(res.body.data.status).toBe('ACTIVE');
      expect(res.body.data.items).toEqual([]);
    });

    it('should add items to cart and reserve stock', async () => {
      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId: laptopId, quantity: 1 })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId: mouseId, quantity: 3 })
        .expect(201);

      const laptopRes = await request(app.getHttpServer()).get(`/products/${laptopId}`);
      expect(laptopRes.body.data.stock).toBe(4);

      const mouseRes = await request(app.getHttpServer()).get(`/products/${mouseId}`);
      expect(mouseRes.body.data.stock).toBe(17);
    });

    it('should show cart with discounts applied', async () => {
      const res = await request(app.getHttpServer())
        .get(`/carts/${cartId}`)
        .expect(200);

      const cart = res.body.data;
      expect(cart.items).toHaveLength(2);
      expect(cart.subtotal).toBe(1680);
      expect(cart.discounts).toHaveLength(3);
      expect(cart.totalDiscount).toBe(310);
      expect(cart.total).toBe(1370);
    });

    it('should update item quantity', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/carts/${cartId}/items/${mouseId}`)
        .send({ quantity: 6 })
        .expect(200);

      const mouseItem = res.body.data.items.find((i: any) => i.productId === mouseId);
      expect(mouseItem.quantity).toBe(6);

      const mouseRes = await request(app.getHttpServer()).get(`/products/${mouseId}`);
      expect(mouseRes.body.data.stock).toBe(14);
    });

    it('should remove item from cart and release stock', async () => {
      await request(app.getHttpServer())
        .delete(`/carts/${cartId}/items/${mouseId}`)
        .expect(204);

      const mouseRes = await request(app.getHttpServer()).get(`/products/${mouseId}`);
      expect(mouseRes.body.data.stock).toBe(20);

      const cartRes = await request(app.getHttpServer()).get(`/carts/${cartId}`);
      expect(cartRes.body.data.items).toHaveLength(1);
    });

    it('should re-add mouse for checkout', async () => {
      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId: mouseId, quantity: 3 })
        .expect(201);
    });

    it('should checkout successfully with purchase summary', async () => {
      const res = await request(app.getHttpServer())
        .post(`/carts/${cartId}/checkout`)
        .expect(201);

      const summary = res.body.data;
      expect(summary.checkedOutAt).toBeDefined();
      expect(summary.items).toHaveLength(2);
      expect(summary.subtotal).toBe(1680);
      expect(summary.discounts.length).toBeGreaterThan(0);
      expect(summary.total).toBeLessThan(summary.subtotal);
    });

    it('should not allow checkout on already checked-out cart', async () => {
      const res = await request(app.getHttpServer())
        .post(`/carts/${cartId}/checkout`)
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Cart Checked Out');
    });
  });

  // --- Cart Edge Cases ---

  describe('Cart Edge Cases', () => {
    it('should add quantity to existing item when adding same product again', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Headphones', price: 50, stock: 10 });
      const productId = product.body.data.id;

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 2 })
        .expect(201);

      const res = await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 3 })
        .expect(201);

      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].quantity).toBe(5);

      const stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(5);
    });

    it('should fail checkout on an empty cart', async () => {
      const cart = await request(app.getHttpServer()).post('/carts');

      const res = await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/checkout`)
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('empty');
    });

    it('should reject adding item to a checked-out cart', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'USB Cable', price: 10, stock: 5 });
      const productId = product.body.data.id;

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 1 });

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/checkout`)
        .expect(201);

      const res = await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 1 })
        .expect(400);

      expect(res.body.error).toBe('Cart Checked Out');
    });

    it('should reject viewing a non-existent cart', async () => {
      await request(app.getHttpServer())
        .get('/carts/non-existent-id')
        .expect(404);
    });

    it('should remove item when updating quantity to 0', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Sticker', price: 2, stock: 100 });
      const productId = product.body.data.id;

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 5 });

      const res = await request(app.getHttpServer())
        .patch(`/carts/${cartId}/items/${productId}`)
        .send({ quantity: 0 })
        .expect(200);

      expect(res.body.data.items).toHaveLength(0);

      const stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(100);
    });

    it('should reject removing an item not in the cart', async () => {
      const cart = await request(app.getHttpServer()).post('/carts');

      await request(app.getHttpServer())
        .delete(`/carts/${cart.body.data.id}/items/non-existent-product`)
        .expect(404);
    });

    it('should reject adding more stock than available', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Rare Gem', price: 500, stock: 2 });

      const cart = await request(app.getHttpServer()).post('/carts');

      const res = await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId: product.body.data.id, quantity: 5 })
        .expect(400);

      expect(res.body.error).toBe('Insufficient Stock');
    });
  });

  // --- Discount Scenarios ---

  describe('Discount Scenarios', () => {
    it('GET /discounts/:id — should return discount details', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Summer Sale',
          type: 'PERCENTAGE',
          rule: { percentage: 20 },
        });

      const res = await request(app.getHttpServer())
        .get(`/discounts/${createRes.body.data.id}`)
        .expect(200);

      expect(res.body.data.name).toBe('Summer Sale');
      expect(res.body.data.type).toBe('PERCENTAGE');
      expect(res.body.data.active).toBe(true);
    });

    it('GET /discounts/nonexistent — should return 404', async () => {
      await request(app.getHttpServer())
        .get('/discounts/nonexistent')
        .expect(404);
    });

    it('deactivated discounts should not apply at checkout', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Widget', price: 100, stock: 10 });
      const productId = product.body.data.id;

      const discount = await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: '50% off Widgets',
          type: 'PERCENTAGE',
          rule: { percentage: 50, productId },
        });

      // Deactivate the discount
      await request(app.getHttpServer())
        .patch(`/discounts/${discount.body.data.id}`)
        .send({ active: false });

      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId, quantity: 1 });

      const res = await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/checkout`)
        .expect(201);

      // The 50% discount should not apply since it's deactivated
      const widgetDiscount = res.body.data.discounts.find(
        (d: any) => d.name === '50% off Widgets',
      );
      expect(widgetDiscount).toBeUndefined();
    });

    it('BUY_X_GET_Y discount should calculate free items correctly', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'T-Shirt', price: 25, stock: 20 });
      const productId = product.body.data.id;

      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Buy 1 Get 1 Free T-Shirt',
          type: 'BUY_X_GET_Y',
          rule: { productId, buyQuantity: 1, freeQuantity: 1 },
        });

      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId, quantity: 4 });

      const res = await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/checkout`)
        .expect(201);

      // 4 shirts at $25 = $100 subtotal, Buy 1 Get 1 Free = 2 free = $50 savings
      expect(res.body.data.subtotal).toBe(100);
      const b1g1 = res.body.data.discounts.find(
        (d: any) => d.name === 'Buy 1 Get 1 Free T-Shirt',
      );
      expect(b1g1).toBeDefined();
      expect(b1g1.savings).toBe(50);
    });

    it('FIXED_AMOUNT discount should not apply below minimum', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Cheap Pen', price: 5, stock: 10 });

      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId: product.body.data.id, quantity: 1 });

      const res = await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/checkout`)
        .expect(201);

      // Cart subtotal is $5, which is below $1000 minimum for existing FIXED_AMOUNT discount
      const fixedDiscount = res.body.data.discounts.find(
        (d: any) => d.type === 'FIXED_AMOUNT',
      );
      expect(fixedDiscount).toBeUndefined();
    });
  });

  // --- Stock Integrity After Checkout ---

  describe('Stock Integrity', () => {
    it('should permanently deduct stock after successful checkout', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Monitor', price: 300, stock: 10 });
      const productId = product.body.data.id;

      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId, quantity: 3 });

      // Stock reserved: 10 - 3 = 7
      let stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(7);

      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/checkout`)
        .expect(201);

      // After checkout, stock remains at 7 (reservation is finalized, not re-added)
      stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(7);
    });
  });

  // --- Cart Expiry ---

  describe('Cart Expiry', () => {
    it('should return 410 Gone when accessing an expired cart', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Expiry Test Item', price: 30, stock: 10 });
      const productId = product.body.data.id;

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 2 })
        .expect(201);

      // Verify stock is reserved
      let stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(8);

      // Simulate expiry by manipulating lastActivityAt directly
      const cartsRepo = app.get(CartsRepository);
      const cartEntity = cartsRepo.findById(cartId);
      cartEntity!.lastActivityAt = new Date(Date.now() - 3 * 60 * 1000); // 3 minutes ago

      // Access the cart — should trigger lazy expiry
      const res = await request(app.getHttpServer())
        .get(`/carts/${cartId}`)
        .expect(410);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Cart Expired');

      // Stock should be released
      stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(10);
    });

    it('should reject checkout on an expired cart', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Expiry Checkout Item', price: 20, stock: 5 });

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId: product.body.data.id, quantity: 1 });

      // Simulate expiry
      const cartsRepo = app.get(CartsRepository);
      const cartEntity = cartsRepo.findById(cartId);
      cartEntity!.lastActivityAt = new Date(Date.now() - 3 * 60 * 1000);

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/checkout`)
        .expect(410);
    });

    it('should reject adding items to an expired cart', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Expiry Add Item', price: 15, stock: 5 });

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      // Simulate expiry (even empty cart)
      const cartsRepo = app.get(CartsRepository);
      const cartEntity = cartsRepo.findById(cartId);
      cartEntity!.lastActivityAt = new Date(Date.now() - 3 * 60 * 1000);

      const res = await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId: product.body.data.id, quantity: 1 })
        .expect(410);

      expect(res.body.error).toBe('Cart Expired');
    });
  });

  // --- Checkout Conflict (409) ---

  describe('Checkout Conflict', () => {
    it('should return 409 with shortages when product is deleted after adding to cart', async () => {
      const product = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Soon Deleted', price: 50, stock: 5 });
      const productId = product.body.data.id;

      const cart = await request(app.getHttpServer()).post('/carts');
      const cartId = cart.body.data.id;

      await request(app.getHttpServer())
        .post(`/carts/${cartId}/items`)
        .send({ productId, quantity: 2 })
        .expect(201);

      // Back-office deletes the product after customer added it to cart
      await request(app.getHttpServer())
        .delete(`/products/${productId}`)
        .expect(204);

      // Checkout should fail with 409 conflict
      const res = await request(app.getHttpServer())
        .post(`/carts/${cartId}/checkout`)
        .expect(409);

      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Checkout Conflict');
      expect(res.body.details.shortages).toBeDefined();
      expect(res.body.details.shortages).toHaveLength(1);
      expect(res.body.details.shortages[0].productId).toBe(productId);
      expect(res.body.details.shortages[0].available).toBe(0);
    });
  });

  // --- Concurrent Carts ---

  describe('Concurrent Carts', () => {
    it('should block second customer when stock is exhausted', async () => {
      const productRes = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Limited Item', price: 100, stock: 3 });
      const productId = productRes.body.data.id;

      const cartA = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cartA.body.data.id}/items`)
        .send({ productId, quantity: 2 })
        .expect(201);

      const cartB = await request(app.getHttpServer()).post('/carts');
      const failRes = await request(app.getHttpServer())
        .post(`/carts/${cartB.body.data.id}/items`)
        .send({ productId, quantity: 2 })
        .expect(400);

      expect(failRes.body.success).toBe(false);
      expect(failRes.body.error).toBe('Insufficient Stock');

      await request(app.getHttpServer())
        .post(`/carts/${cartB.body.data.id}/items`)
        .send({ productId, quantity: 1 })
        .expect(201);

      const stockRes = await request(app.getHttpServer()).get(`/products/${productId}`);
      expect(stockRes.body.data.stock).toBe(0);
    });
  });

  // --- Validation ---

  describe('Input Validation', () => {
    it('should reject adding item with quantity 0', async () => {
      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId: 'some-id', quantity: 0 })
        .expect(400);
    });

    it('should reject adding item with negative quantity', async () => {
      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId: 'some-id', quantity: -1 })
        .expect(400);
    });

    it('should reject creating product with negative price', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Bad', price: -10, stock: 5 })
        .expect(400);
    });

    it('should reject creating product with empty name', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .send({ name: '', price: 10, stock: 5 })
        .expect(400);
    });

    it('should reject creating product with price having too many decimals', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Precise', price: 10.999, stock: 5 })
        .expect(400);
    });

    it('should reject adding item with non-UUID productId', async () => {
      const cart = await request(app.getHttpServer()).post('/carts');
      await request(app.getHttpServer())
        .post(`/carts/${cart.body.data.id}/items`)
        .send({ productId: 'not-a-uuid', quantity: 1 })
        .expect(400);
    });

    it('should reject creating discount with invalid PERCENTAGE rule', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Bad Discount',
          type: 'PERCENTAGE',
          rule: { wrongField: 10 },
        })
        .expect(400);
    });

    it('should reject creating discount with percentage > 100', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Too Much',
          type: 'PERCENTAGE',
          rule: { percentage: 150 },
        })
        .expect(400);
    });

    it('should reject creating BUY_X_GET_Y discount without productId', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Bad BXGY',
          type: 'BUY_X_GET_Y',
          rule: { buyQuantity: 2, freeQuantity: 1 },
        })
        .expect(400);
    });

    it('should reject creating FIXED_AMOUNT discount with negative amount', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: 'Bad Fixed',
          type: 'FIXED_AMOUNT',
          rule: { amount: -10, minimumCartTotal: 50 },
        })
        .expect(400);
    });

    it('should reject creating discount with empty name', async () => {
      await request(app.getHttpServer())
        .post('/discounts')
        .send({
          name: '',
          type: 'PERCENTAGE',
          rule: { percentage: 10 },
        })
        .expect(400);
    });

    it('should trim whitespace from product name', async () => {
      const res = await request(app.getHttpServer())
        .post('/products')
        .send({ name: '  Trimmed Product  ', price: 10, stock: 5 })
        .expect(201);

      expect(res.body.data.name).toBe('Trimmed Product');
    });

    it('should strip unknown fields from request body', async () => {
      const res = await request(app.getHttpServer())
        .post('/products')
        .send({ name: 'Clean', price: 10, stock: 5, hackerField: 'evil' })
        .expect(201);

      expect(res.body.data.hackerField).toBeUndefined();
    });
  });
});
