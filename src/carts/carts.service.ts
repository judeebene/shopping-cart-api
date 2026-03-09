
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  OnModuleDestroy,
} from '@nestjs/common';
import {
  CartExpiredException,
  CartCheckedOutException,
  CheckoutConflictException,
} from '../common/exceptions/domain.exceptions';
import { v4 as uuidv4 } from 'uuid';
import { Cart, CartItem, CartStatus } from './entities/cart.entity';
import { CartsRepository } from './carts.repository';
import { ProductsService } from '../products/products.service';
import { DiscountsService, AppliedDiscount } from '../discounts/discounts.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

const CART_EXPIRY_MS = 2 * 60 * 1000; // 2 minutes

export interface CartDetails {
  id: string;
  items: CartItem[];
  status: CartStatus;
  subtotal: number;
  discounts: AppliedDiscount[];
  totalDiscount: number;
  total: number;
}

export interface CheckoutSummary extends CartDetails {
  checkedOutAt: Date;
}

@Injectable()
export class CartsService implements OnModuleDestroy {
  private expiryInterval: ReturnType<typeof setInterval>;

  constructor(
    private readonly repository: CartsRepository,
    private readonly productsService: ProductsService,
    private readonly discountsService: DiscountsService,
  ) {
    // Background cleanup every 30 seconds
    this.expiryInterval = setInterval(() => {
      try {
        this.expireInactiveCarts();
      } catch {
        // Log but don't crash — expiry will retry on next interval or lazily on access
      }
    }, 30_000);
  }

  onModuleDestroy(): void {
    clearInterval(this.expiryInterval);
  }

  create(): Cart {
    const cart: Cart = {
      id: uuidv4(),
      items: [],
      status: CartStatus.ACTIVE,
      lastActivityAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return this.repository.create(cart);
  }

  getDetails(id: string): CartDetails {
    const cart = this.getActiveCart(id);
    return this.buildCartDetails(cart);
  }

  addItem(cartId: string, dto: AddCartItemDto): CartDetails {
    const cart = this.getActiveCart(cartId);
    const product = this.productsService.findOne(dto.productId);

    const existingItem = cart.items.find((i) => i.productId === dto.productId);
    if (existingItem) {
      this.productsService.reserveStock(dto.productId, dto.quantity);
      existingItem.quantity += dto.quantity;
    } else {
      this.productsService.reserveStock(dto.productId, dto.quantity);
      cart.items.push({
        productId: product.id,
        productName: product.name,
        quantity: dto.quantity,
        unitPrice: product.price,
      });
    }

    this.touchCart(cart);
    return this.buildCartDetails(cart);
  }

  updateItem(cartId: string, productId: string, dto: UpdateCartItemDto): CartDetails {
    const cart = this.getActiveCart(cartId);
    const item = cart.items.find((i) => i.productId === productId);
    if (!item) {
      throw new NotFoundException(`Item ${productId} not found in cart`);
    }

    if (dto.quantity === 0) {
      return this.removeItem(cartId, productId);
    }

    const diff = dto.quantity - item.quantity;
    if (diff > 0) {
      this.productsService.reserveStock(productId, diff);
    } else if (diff < 0) {
      this.productsService.releaseStock(productId, Math.abs(diff));
    }

    item.quantity = dto.quantity;
    this.touchCart(cart);
    return this.buildCartDetails(cart);
  }

  removeItem(cartId: string, productId: string): CartDetails {
    const cart = this.getActiveCart(cartId);
    const itemIndex = cart.items.findIndex((i) => i.productId === productId);
    if (itemIndex === -1) {
      throw new NotFoundException(`Item ${productId} not found in cart`);
    }

    const item = cart.items[itemIndex];
    this.productsService.releaseStock(productId, item.quantity);
    cart.items.splice(itemIndex, 1);

    this.touchCart(cart);
    return this.buildCartDetails(cart);
  }

  checkout(cartId: string): CheckoutSummary {
    const cart = this.getActiveCart(cartId);

    if (cart.items.length === 0) {
      throw new BadRequestException('Cannot checkout an empty cart');
    }

    // Stock was reserved at add-to-cart time, but back-office may have reduced
    // stock since then via PATCH (e.g. manual adjustment). Re-validate before finalizing.
    // After reservation, product.stock reflects remaining available stock.
    // If back-office set stock below 0, our reservation is no longer fully covered.
    const shortages: { productId: string; productName: string; requested: number; available: number }[] = [];
    for (const item of cart.items) {
      try {
        const product = this.productsService.findOne(item.productId);
        // product.stock is what remains AFTER our reservation was deducted.
        // If back-office manually reduced stock, product.stock could go negative,
        // meaning our reservation is no longer fully covered.
        if (product.stock < 0) {
          shortages.push({
            productId: item.productId,
            productName: item.productName,
            requested: item.quantity,
            available: Math.max(0, item.quantity + product.stock),
          });
        }
      } catch {
        // Product was deleted after being added to cart
        shortages.push({
          productId: item.productId,
          productName: item.productName,
          requested: item.quantity,
          available: 0,
        });
      }
    }

    if (shortages.length > 0) {
      // Don't release-and-re-reserve (that creates a window for stock-snatching).
      // Cart remains ACTIVE with existing reservations intact so the customer
      // can adjust quantities or remove problem items before retrying.
      throw new CheckoutConflictException(shortages);
    }

    // Stock is already reserved — finalize checkout
    const details = this.buildCartDetails(cart);

    cart.status = CartStatus.CHECKED_OUT;
    cart.updatedAt = new Date();

    return {
      ...details,
      checkedOutAt: new Date(),
    };
  }

  private getActiveCart(id: string): Cart {
    const cart = this.repository.findById(id);
    if (!cart) {
      throw new NotFoundException(`Cart ${id} not found`);
    }

    // Lazy expiry check
    if (cart.status === CartStatus.ACTIVE && this.isExpired(cart)) {
      this.expireCart(cart);
    }

    if (cart.status === CartStatus.EXPIRED) {
      throw new CartExpiredException();
    }

    if (cart.status === CartStatus.CHECKED_OUT) {
      throw new CartCheckedOutException();
    }

    return cart;
  }

  private touchCart(cart: Cart): void {
    cart.lastActivityAt = new Date();
    cart.updatedAt = new Date();
  }

  private isExpired(cart: Cart): boolean {
    return Date.now() - cart.lastActivityAt.getTime() > CART_EXPIRY_MS;
  }

  private expireCart(cart: Cart): void {
    for (const item of cart.items) {
      this.productsService.releaseStock(item.productId, item.quantity);
    }
    cart.status = CartStatus.EXPIRED;
    cart.updatedAt = new Date();
  }

  private expireInactiveCarts(): void {
    const activeCarts = this.repository.findActiveByStatus(CartStatus.ACTIVE);
    for (const cart of activeCarts) {
      if (this.isExpired(cart)) {
        this.expireCart(cart);
      }
    }
  }

  private buildCartDetails(cart: Cart): CartDetails {
    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );

    const discounts = this.discountsService.applyDiscounts(cart.items, subtotal);
    const totalDiscount = discounts.reduce((sum, d) => sum + d.savings, 0);
    const total = Math.max(0, subtotal - totalDiscount);

    return {
      id: cart.id,
      items: cart.items,
      status: cart.status,
      subtotal: Math.round(subtotal * 100) / 100,
      discounts,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      total: Math.round(total * 100) / 100,
    };
  }
}