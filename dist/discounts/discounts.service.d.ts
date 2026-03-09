import { Discount } from './entities/discount.entity';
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
export declare class DiscountsService {
    private readonly repository;
    constructor(repository: DiscountsRepository);
    create(dto: CreateDiscountDto): Discount;
    findAll(): Discount[];
    findOne(id: string): Discount;
    update(id: string, dto: UpdateDiscountDto): Discount;
    private validateRule;
    applyDiscounts(items: CartItem[], subtotal: number): AppliedDiscount[];
    private calculateSavings;
    private calculatePercentage;
    private calculateBuyXGetY;
    private calculateFixedAmount;
}
