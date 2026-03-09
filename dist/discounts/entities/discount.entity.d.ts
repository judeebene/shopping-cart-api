export declare enum DiscountType {
    PERCENTAGE = "PERCENTAGE",
    BUY_X_GET_Y = "BUY_X_GET_Y",
    FIXED_AMOUNT = "FIXED_AMOUNT"
}
export declare class Discount {
    id: string;
    name: string;
    type: DiscountType;
    rule: PercentageRule | BuyXGetYRule | FixedAmountRule;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface PercentageRule {
    percentage: number;
    productId?: string;
}
export interface BuyXGetYRule {
    productId: string;
    buyQuantity: number;
    freeQuantity: number;
}
export interface FixedAmountRule {
    amount: number;
    minimumCartTotal: number;
}
