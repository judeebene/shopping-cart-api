import { InMemoryRepository } from '../common/repositories/base.repository';
import { Discount } from './entities/discount.entity';
export declare class DiscountsRepository extends InMemoryRepository<Discount> {
    findActive(): Discount[];
}
