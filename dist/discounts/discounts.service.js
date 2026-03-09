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
exports.DiscountsService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const discount_entity_1 = require("./entities/discount.entity");
const discounts_repository_1 = require("./discounts.repository");
let DiscountsService = class DiscountsService {
    repository;
    constructor(repository) {
        this.repository = repository;
    }
    create(dto) {
        this.validateRule(dto.type, dto.rule);
        const discount = {
            id: (0, uuid_1.v4)(),
            name: dto.name.trim(),
            type: dto.type,
            rule: dto.rule,
            active: dto.active ?? true,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        return this.repository.create(discount);
    }
    findAll() {
        return this.repository.findActive();
    }
    findOne(id) {
        const discount = this.repository.findById(id);
        if (!discount) {
            throw new common_1.NotFoundException(`Discount ${id} not found`);
        }
        return discount;
    }
    update(id, dto) {
        const existing = this.findOne(id);
        if (dto.rule) {
            const effectiveType = dto.type ?? existing.type;
            this.validateRule(effectiveType, dto.rule);
        }
        const partial = { ...dto, updatedAt: new Date() };
        if (dto.name !== undefined)
            partial.name = dto.name.trim();
        const updated = this.repository.update(id, partial);
        return updated;
    }
    validateRule(type, rule) {
        switch (type) {
            case discount_entity_1.DiscountType.PERCENTAGE: {
                if (typeof rule.percentage !== 'number' || rule.percentage <= 0 || rule.percentage > 100) {
                    throw new common_1.BadRequestException('PERCENTAGE rule requires "percentage" (number, 1-100)');
                }
                if (rule.productId !== undefined && typeof rule.productId !== 'string') {
                    throw new common_1.BadRequestException('PERCENTAGE rule "productId" must be a string if provided');
                }
                break;
            }
            case discount_entity_1.DiscountType.BUY_X_GET_Y: {
                if (typeof rule.productId !== 'string' || !rule.productId) {
                    throw new common_1.BadRequestException('BUY_X_GET_Y rule requires "productId" (string)');
                }
                if (typeof rule.buyQuantity !== 'number' || !Number.isInteger(rule.buyQuantity) || rule.buyQuantity < 1) {
                    throw new common_1.BadRequestException('BUY_X_GET_Y rule requires "buyQuantity" (integer >= 1)');
                }
                if (typeof rule.freeQuantity !== 'number' || !Number.isInteger(rule.freeQuantity) || rule.freeQuantity < 1) {
                    throw new common_1.BadRequestException('BUY_X_GET_Y rule requires "freeQuantity" (integer >= 1)');
                }
                break;
            }
            case discount_entity_1.DiscountType.FIXED_AMOUNT: {
                if (typeof rule.amount !== 'number' || rule.amount <= 0) {
                    throw new common_1.BadRequestException('FIXED_AMOUNT rule requires "amount" (number > 0)');
                }
                if (typeof rule.minimumCartTotal !== 'number' || rule.minimumCartTotal < 0) {
                    throw new common_1.BadRequestException('FIXED_AMOUNT rule requires "minimumCartTotal" (number >= 0)');
                }
                break;
            }
        }
    }
    applyDiscounts(items, subtotal) {
        const activeDiscounts = this.findAll();
        const applied = [];
        for (const discount of activeDiscounts) {
            const savings = Math.round(this.calculateSavings(discount, items, subtotal) * 100) / 100;
            if (savings > 0) {
                applied.push({
                    discountId: discount.id,
                    name: discount.name,
                    type: discount.type,
                    savings,
                });
            }
        }
        return applied;
    }
    calculateSavings(discount, items, subtotal) {
        switch (discount.type) {
            case discount_entity_1.DiscountType.PERCENTAGE:
                return this.calculatePercentage(discount.rule, items, subtotal);
            case discount_entity_1.DiscountType.BUY_X_GET_Y:
                return this.calculateBuyXGetY(discount.rule, items);
            case discount_entity_1.DiscountType.FIXED_AMOUNT:
                return this.calculateFixedAmount(discount.rule, subtotal);
            default:
                return 0;
        }
    }
    calculatePercentage(rule, items, subtotal) {
        const rate = rule.percentage / 100;
        if (rule.productId) {
            const item = items.find((i) => i.productId === rule.productId);
            if (!item)
                return 0;
            return item.unitPrice * item.quantity * rate;
        }
        return subtotal * rate;
    }
    calculateBuyXGetY(rule, items) {
        const item = items.find((i) => i.productId === rule.productId);
        if (!item)
            return 0;
        const groupSize = rule.buyQuantity + rule.freeQuantity;
        const fullGroups = Math.floor(item.quantity / groupSize);
        const freeUnits = fullGroups * rule.freeQuantity;
        return freeUnits * item.unitPrice;
    }
    calculateFixedAmount(rule, subtotal) {
        if (subtotal < rule.minimumCartTotal)
            return 0;
        return Math.min(rule.amount, subtotal);
    }
};
exports.DiscountsService = DiscountsService;
exports.DiscountsService = DiscountsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [discounts_repository_1.DiscountsRepository])
], DiscountsService);
//# sourceMappingURL=discounts.service.js.map