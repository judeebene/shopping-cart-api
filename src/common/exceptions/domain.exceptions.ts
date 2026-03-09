import { HttpException, HttpStatus } from '@nestjs/common';

export class InsufficientStockException extends HttpException {
  constructor(productName: string, requested: number, available: number) {
    super(
      {
        message: `Insufficient stock for "${productName}": requested ${requested}, available ${available}`,
        error: 'Insufficient Stock',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class CartExpiredException extends HttpException {
  constructor() {
    super(
      {
        message: 'Cart has expired. Please create a new cart.',
        error: 'Cart Expired',
      },
      HttpStatus.GONE,
    );
  }
}

export class CartCheckedOutException extends HttpException {
  constructor() {
    super(
      {
        message: 'Cart has already been checked out.',
        error: 'Cart Checked Out',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class CheckoutConflictException extends HttpException {
  constructor(shortages: { productId: string; productName: string; requested: number; available: number }[]) {
    super(
      {
        message: 'Insufficient stock for one or more items',
        error: 'Checkout Conflict',
        shortages,
      },
      HttpStatus.CONFLICT,
    );
  }
}