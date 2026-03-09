import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  Discount,
  DiscountType,
  PercentageRule,
  BuyXGetYRule,
  FixedAmountRule,
} from './entities/discount.entity';
import { DiscountsRepository } from './discounts.repository';
import { CreateDiscountDto } from './dto/create-discount.dto';
import { UpdateDiscountDto } from './dto/update-discount.dto';
import { CartItem } from '../carts/entities/cart.entity';

export interface AppliedDiscount {
  discountId: string;
  name: string;
  type: string;
  savings: number;
}

@Injectable()
export class DiscountsService {
  constructor(private readonly repository: DiscountsRepository) {}

  create(dto: CreateDiscountDto): Discount {
    this.validateRule(dto.type, dto.rule);

    const discount: Discount = {
      id: uuidv4(),
      name: dto.name.trim(),
      type: dto.type,
      rule: dto.rule as unknown as Discount['rule'],
      active: dto.active ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return this.repository.create(discount);
  }

  findAll(): Discount[] {
    return this.repository.findActive();
  }

  findOne(id: string): Discount {
    const discount = this.repository.findById(id);
    if (!discount) {
      throw new NotFoundException(`Discount ${id} not found`);
    }
    return discount;
  }

  update(id: string, dto: UpdateDiscountDto): Discount {
    const existing = this.findOne(id); // throws if not found

    // Validate rule if provided — use the new type or fall back to existing type
    if (dto.rule) {
      const effectiveType = dto.type ?? existing.type;
      this.validateRule(effectiveType, dto.rule);
    }

    const partial = { ...dto, updatedAt: new Date() } as Partial<Discount>;
    if (dto.name !== undefined) partial.name = dto.name.trim();
    const updated = this.repository.update(id, partial);
    return updated!;
  }

  private validateRule(type: DiscountType, rule: Record<string, unknown>): void {
    switch (type) {
      case DiscountType.PERCENTAGE: {
        if (typeof rule.percentage !== 'number' || rule.percentage <= 0 || rule.percentage > 100) {
          throw new BadRequestException('PERCENTAGE rule requires "percentage" (number, 1-100)');
        }
        if (rule.productId !== undefined && typeof rule.productId !== 'string') {
          throw new BadRequestException('PERCENTAGE rule "productId" must be a string if provided');
        }
        break;
      }
      case DiscountType.BUY_X_GET_Y: {
        if (typeof rule.productId !== 'string' || !rule.productId) {
          throw new BadRequestException('BUY_X_GET_Y rule requires "productId" (string)');
        }
        if (typeof rule.buyQuantity !== 'number' || !Number.isInteger(rule.buyQuantity) || rule.buyQuantity < 1) {
          throw new BadRequestException('BUY_X_GET_Y rule requires "buyQuantity" (integer >= 1)');
        }
        if (typeof rule.freeQuantity !== 'number' || !Number.isInteger(rule.freeQuantity) || rule.freeQuantity < 1) {
          throw new BadRequestException('BUY_X_GET_Y rule requires "freeQuantity" (integer >= 1)');
        }
        break;
      }
      case DiscountType.FIXED_AMOUNT: {
        if (typeof rule.amount !== 'number' || rule.amount <= 0) {
          throw new BadRequestException('FIXED_AMOUNT rule requires "amount" (number > 0)');
        }
        if (typeof rule.minimumCartTotal !== 'number' || rule.minimumCartTotal < 0) {
          throw new BadRequestException('FIXED_AMOUNT rule requires "minimumCartTotal" (number >= 0)');
        }
        break;
      }
    }
  }

  applyDiscounts(items: CartItem[], subtotal: number): AppliedDiscount[] {
    const activeDiscounts = this.findAll();
    const applied: AppliedDiscount[] = [];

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

  private calculateSavings(
    discount: Discount,
    items: CartItem[],
    subtotal: number,
  ): number {
    switch (discount.type) {
      case DiscountType.PERCENTAGE:
        return this.calculatePercentage(discount.rule as PercentageRule, items, subtotal);
      case DiscountType.BUY_X_GET_Y:
        return this.calculateBuyXGetY(discount.rule as BuyXGetYRule, items);
      case DiscountType.FIXED_AMOUNT:
        return this.calculateFixedAmount(discount.rule as FixedAmountRule, subtotal);
      default:
        return 0;
    }
  }

  /**
   * PERCENTAGE: X% off a specific product or entire cart.
   * - If productId is set, applies only to that product's line total.
   * - If productId is undefined, applies to the entire cart subtotal.
   */
  private calculatePercentage(
    rule: PercentageRule,
    items: CartItem[],
    subtotal: number,
  ): number {
    const rate = rule.percentage / 100;

    if (rule.productId) {
      const item = items.find((i) => i.productId === rule.productId);
      if (!item) return 0;
      return item.unitPrice * item.quantity * rate;
    }

    return subtotal * rate;
  }

  /**
   * BUY_X_GET_Y: Buy X units of a product, get Y units free.
   * e.g. Buy 2 Get 1 Free: for every 3 units, 1 is free.
   * Savings = number of free units * unit price.
   */
  private calculateBuyXGetY(rule: BuyXGetYRule, items: CartItem[]): number {
    const item = items.find((i) => i.productId === rule.productId);
    if (!item) return 0;

    const groupSize = rule.buyQuantity + rule.freeQuantity;
    const fullGroups = Math.floor(item.quantity / groupSize);
    const freeUnits = fullGroups * rule.freeQuantity;

    return freeUnits * item.unitPrice;
  }

  /**
   * FIXED_AMOUNT: Flat discount when cart subtotal meets a minimum threshold.
   * e.g. $15 off orders over $100.
   * Savings capped at subtotal to prevent negative totals.
   */
  private calculateFixedAmount(rule: FixedAmountRule, subtotal: number): number {
    if (subtotal < rule.minimumCartTotal) return 0;
    return Math.min(rule.amount, subtotal);
  }
}