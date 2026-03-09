import { HttpException } from '@nestjs/common';
export declare class InsufficientStockException extends HttpException {
    constructor(productName: string, requested: number, available: number);
}
export declare class CartExpiredException extends HttpException {
    constructor();
}
export declare class CartCheckedOutException extends HttpException {
    constructor();
}
export declare class CheckoutConflictException extends HttpException {
    constructor(shortages: {
        productId: string;
        productName: string;
        requested: number;
        available: number;
    }[]);
}
