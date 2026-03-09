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
exports.Cart = exports.CartItem = exports.CartStatus = void 0;
const swagger_1 = require("@nestjs/swagger");
var CartStatus;
(function (CartStatus) {
    CartStatus["ACTIVE"] = "ACTIVE";
    CartStatus["CHECKED_OUT"] = "CHECKED_OUT";
    CartStatus["EXPIRED"] = "EXPIRED";
})(CartStatus || (exports.CartStatus = CartStatus = {}));
class CartItem {
    productId;
    productName;
    quantity;
    unitPrice;
}
exports.CartItem = CartItem;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    __metadata("design:type", String)
], CartItem.prototype, "productId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Gaming Laptop' }),
    __metadata("design:type", String)
], CartItem.prototype, "productName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], CartItem.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 999.99 }),
    __metadata("design:type", Number)
], CartItem.prototype, "unitPrice", void 0);
class Cart {
    id;
    items;
    status;
    lastActivityAt;
    createdAt;
    updatedAt;
}
exports.Cart = Cart;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    __metadata("design:type", String)
], Cart.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CartItem] }),
    __metadata("design:type", Array)
], Cart.prototype, "items", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: CartStatus, example: CartStatus.ACTIVE }),
    __metadata("design:type", String)
], Cart.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], Cart.prototype, "lastActivityAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], Cart.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], Cart.prototype, "updatedAt", void 0);
//# sourceMappingURL=cart.entity.js.map