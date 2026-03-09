export declare enum CartStatus {
    ACTIVE = "ACTIVE",
    CHECKED_OUT = "CHECKED_OUT",
    EXPIRED = "EXPIRED"
}
export declare class CartItem {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
}
export declare class Cart {
    id: string;
    items: CartItem[];
    status: CartStatus;
    lastActivityAt: Date;
    createdAt: Date;
    updatedAt: Date;
}
