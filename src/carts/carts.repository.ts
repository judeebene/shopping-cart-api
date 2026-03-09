import { Injectable } from '@nestjs/common';
import { InMemoryRepository } from '../common/repositories/base.repository';
import { Cart, CartStatus } from './entities/cart.entity';

@Injectable()
export class CartsRepository extends InMemoryRepository<Cart> {
  findActiveByStatus(status: CartStatus): Cart[] {
    return this.findAll().filter((cart) => cart.status === status);
  }
}