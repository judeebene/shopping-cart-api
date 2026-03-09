"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartsService = void 0;
const common_1 = require("@nestjs/common");
const domain_exceptions_1 = require("../common/exceptions/domain.exceptions");
const uuid_1 = require("uuid");
const cart_entity_1 = require("./entities/cart.entity");
const carts_repository_1 = require("./carts.repository");
const products_service_1 = require("../products/products.service");
const discounts_service_1 = require("../discounts/discounts.service");
const CART_EXPIRY_MS = 2 * 60 * 1000;
let CartsService = class CartsService {
    repository;
    productsService;
    discountsService;
    expiryInterval;
    constructor(repository, productsService, discountsService) {
        this.repository = repository;
        this.productsService = productsService;
        this.discountsService = discountsService;
        this.expiryInterval = setInterval(() => {
            try {
                this.expireInactiveCarts();
            }
            catch {
            }
        }, 30_000);
    }
    onModuleDestroy() {
        clearInterval(this.expiryInterval);
    }
    create() {
        const cart = {
            id: (0, uuid_1.v4)(),
            items: [],
            status: cart_entity_1.CartStatus.ACTIVE,
            lastActivityAt: new Date(),
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        return this.repository.create(cart);
    }
    getDetails(id) {
        const cart = this.getActiveCart(id);
        return this.buildCartDetails(cart);
    }
    addItem(cartId, dto) {
        const cart = this.getActiveCart(cartId);
        const product = this.productsService.findOne(dto.productId);
        const existingItem = cart.items.find((i) => i.productId === dto.productId);
        if (existingItem) {
            this.productsService.reserveStock(dto.productId, dto.quantity);
            existingItem.quantity += dto.quantity;
        }
        else {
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
    updateItem(cartId, productId, dto) {
        const cart = this.getActiveCart(cartId);
        const item = cart.items.find((i) => i.productId === productId);
        if (!item) {
            throw new common_1.NotFoundException(`Item ${productId} not found in cart`);
        }
        if (dto.quantity === 0) {
            return this.removeItem(cartId, productId);
        }
        const diff = dto.quantity - item.quantity;
        if (diff > 0) {
            this.productsService.reserveStock(productId, diff);
        }
        else if (diff < 0) {
            this.productsService.releaseStock(productId, Math.abs(diff));
        }
        item.quantity = dto.quantity;
        this.touchCart(cart);
        return this.buildCartDetails(cart);
    }
    removeItem(cartId, productId) {
        const cart = this.getActiveCart(cartId);
        const itemIndex = cart.items.findIndex((i) => i.productId === productId);
        if (itemIndex === -1) {
            throw new common_1.NotFoundException(`Item ${productId} not found in cart`);
        }
        const item = cart.items[itemIndex];
        this.productsService.releaseStock(productId, item.quantity);
        cart.items.splice(itemIndex, 1);
        this.touchCart(cart);
        return this.buildCartDetails(cart);
    }
    checkout(cartId) {
        const cart = this.getActiveCart(cartId);
        if (cart.items.length === 0) {
            throw new common_1.BadRequestException('Cannot checkout an empty cart');
        }
        const shortages = [];
        for (const item of cart.items) {
            try {
                const product = this.productsService.findOne(item.productId);
                if (product.stock < 0) {
                    shortages.push({
                        productId: item.productId,
                        productName: item.productName,
                        requested: item.quantity,
                        available: Math.max(0, item.quantity + product.stock),
                    });
                }
            }
            catch {
                shortages.push({
                    productId: item.productId,
                    productName: item.productName,
                    requested: item.quantity,
                    available: 0,
                });
            }
        }
        if (shortages.length > 0) {
            throw new domain_exceptions_1.CheckoutConflictException(shortages);
        }
        const details = this.buildCartDetails(cart);
        cart.status = cart_entity_1.CartStatus.CHECKED_OUT;
        cart.updatedAt = new Date();
        return {
            ...details,
            checkedOutAt: new Date(),
        };
    }
    getActiveCart(id) {
        const cart = this.repository.findById(id);
        if (!cart) {
            throw new common_1.NotFoundException(`Cart ${id} not found`);
        }
        if (cart.status === cart_entity_1.CartStatus.ACTIVE && this.isExpired(cart)) {
            this.expireCart(cart);
        }
        if (cart.status === cart_entity_1.CartStatus.EXPIRED) {
            throw new domain_exceptions_1.CartExpiredException();
        }
        if (cart.status === cart_entity_1.CartStatus.CHECKED_OUT) {
            throw new domain_exceptions_1.CartCheckedOutException();
        }
        return cart;
    }
    touchCart(cart) {
        cart.lastActivityAt = new Date();
        cart.updatedAt = new Date();
    }
    isExpired(cart) {
        return Date.now() - cart.lastActivityAt.getTime() > CART_EXPIRY_MS;
    }
    expireCart(cart) {
        for (const item of cart.items) {
            this.productsService.releaseStock(item.productId, item.quantity);
        }
        cart.status = cart_entity_1.CartStatus.EXPIRED;
        cart.updatedAt = new Date();
    }
    expireInactiveCarts() {
        const activeCarts = this.repository.findActiveByStatus(cart_entity_1.CartStatus.ACTIVE);
        for (const cart of activeCarts) {
            if (this.isExpired(cart)) {
                this.expireCart(cart);
            }
        }
    }
    buildCartDetails(cart) {
        const subtotal = cart.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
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
};
exports.CartsService = CartsService;
exports.CartsService = CartsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [carts_repository_1.CartsRepository,
        products_service_1.ProductsService,
        discounts_service_1.DiscountsService])
], CartsService);
//# sourceMappingURL=carts.service.js.map