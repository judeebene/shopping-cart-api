import { DiscountType } from '../entities/discount.entity';
export declare class CreateDiscountDto {
    name: string;
    type: DiscountType;
    rule: Record<string, unknown>;
    active?: boolean;
}
