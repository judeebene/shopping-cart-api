import { InMemoryRepository } from '../common/repositories/base.repository';
import { Cart, CartStatus } from './entities/cart.entity';
export declare class CartsRepository extends InMemoryRepository<Cart> {
    findActiveByStatus(status: CartStatus): Cart[];
}
