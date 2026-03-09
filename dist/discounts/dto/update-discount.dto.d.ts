import { DiscountType } from '../entities/discount.entity';
export declare class UpdateDiscountDto {
    name?: string;
    type?: DiscountType;
    rule?: Record<string, unknown>;
    active?: boolean;
}
