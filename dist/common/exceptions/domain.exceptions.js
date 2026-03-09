"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CheckoutConflictException = exports.CartCheckedOutException = exports.CartExpiredException = exports.InsufficientStockException = void 0;
const common_1 = require("@nestjs/common");
class InsufficientStockException extends common_1.HttpException {
    constructor(productName, requested, available) {
        super({
            message: `Insufficient stock for "${productName}": requested ${requested}, available ${available}`,
            error: 'Insufficient Stock',
        }, common_1.HttpStatus.BAD_REQUEST);
    }
}
exports.InsufficientStockException = InsufficientStockException;
class CartExpiredException extends common_1.HttpException {
    constructor() {
        super({
            message: 'Cart has expired. Please create a new cart.',
            error: 'Cart Expired',
        }, common_1.HttpStatus.GONE);
    }
}
exports.CartExpiredException = CartExpiredException;
class CartCheckedOutException extends common_1.HttpException {
    constructor() {
        super({
            message: 'Cart has already been checked out.',
            error: 'Cart Checked Out',
        }, common_1.HttpStatus.BAD_REQUEST);
    }
}
exports.CartCheckedOutException = CartCheckedOutException;
class CheckoutConflictException extends common_1.HttpException {
    constructor(shortages) {
        super({
            message: 'Insufficient stock for one or more items',
            error: 'Checkout Conflict',
            shortages,
        }, common_1.HttpStatus.CONFLICT);
    }
}
exports.CheckoutConflictException = CheckoutConflictException;
//# sourceMappingURL=domain.exceptions.js.map