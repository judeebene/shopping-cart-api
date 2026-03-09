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
exports.CreateDiscountDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const discount_entity_1 = require("../entities/discount.entity");
class CreateDiscountDto {
    name;
    type;
    rule;
    active;
}
exports.CreateDiscountDto = CreateDiscountDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '10% off Laptops', description: 'Discount name' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Discount name cannot be empty' }),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], CreateDiscountDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: discount_entity_1.DiscountType, example: discount_entity_1.DiscountType.PERCENTAGE, description: 'Discount type' }),
    (0, class_validator_1.IsEnum)(discount_entity_1.DiscountType),
    __metadata("design:type", String)
], CreateDiscountDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: { percentage: 10, productId: '550e8400-e29b-41d4-a716-446655440000' },
        description: 'Type-specific rule configuration. PERCENTAGE: { percentage, productId? }, BUY_X_GET_Y: { productId, buyQuantity, freeQuantity }, FIXED_AMOUNT: { amount, minimumCartTotal }',
    }),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], CreateDiscountDto.prototype, "rule", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true, description: 'Whether discount is active (default: true)' }),
    (0, class_validator_1.IsBoolean)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], CreateDiscountDto.prototype, "active", void 0);
//# sourceMappingURL=create-discount.dto.js.map