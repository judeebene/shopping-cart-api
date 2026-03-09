import { OnModuleDestroy } from '@nestjs/common';
import { Cart, CartItem, CartStatus } from './entities/cart.entity';
import { CartsRepository } from './carts.repository';
import { ProductsService } from '../products/products.service';
import { DiscountsService, AppliedDiscount } from '../discounts/discounts.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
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
export declare class CartsService implements OnModuleDestroy {
    private readonly repository;
    private readonly productsService;
    private readonly discountsService;
    private expiryInterval;
    constructor(repository: CartsRepository, productsService: ProductsService, discountsService: DiscountsService);
    onModuleDestroy(): void;
    create(): Cart;
    getDetails(id: string): CartDetails;
    addItem(cartId: string, dto: AddCartItemDto): CartDetails;
    updateItem(cartId: string, productId: string, dto: UpdateCartItemDto): CartDetails;
    removeItem(cartId: string, productId: string): CartDetails;
    checkout(cartId: string): CheckoutSummary;
    private getActiveCart;
    private touchCart;
    private isExpired;
    private expireCart;
    private expireInactiveCarts;
    private buildCartDetails;
}
