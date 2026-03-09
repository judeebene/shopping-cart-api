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
exports.Discount = exports.DiscountType = void 0;
const swagger_1 = require("@nestjs/swagger");
var DiscountType;
(function (DiscountType) {
    DiscountType["PERCENTAGE"] = "PERCENTAGE";
    DiscountType["BUY_X_GET_Y"] = "BUY_X_GET_Y";
    DiscountType["FIXED_AMOUNT"] = "FIXED_AMOUNT";
})(DiscountType || (exports.DiscountType = DiscountType = {}));
class Discount {
    id;
    name;
    type;
    rule;
    active;
    createdAt;
    updatedAt;
}
exports.Discount = Discount;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    __metadata("design:type", String)
], Discount.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '10% off Laptops' }),
    __metadata("design:type", String)
], Discount.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: DiscountType, example: DiscountType.PERCENTAGE }),
    __metadata("design:type", String)
], Discount.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: { percentage: 10, productId: '550e8400-e29b-41d4-a716-446655440000' } }),
    __metadata("design:type", Object)
], Discount.prototype, "rule", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], Discount.prototype, "active", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], Discount.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], Discount.prototype, "updatedAt", void 0);
//# sourceMappingURL=discount.entity.js.map