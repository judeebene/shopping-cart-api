import { Injectable } from '@nestjs/common';
import { InMemoryRepository } from '../common/repositories/base.repository';
import { Discount } from './entities/discount.entity';

@Injectable()
export class DiscountsRepository extends InMemoryRepository<Discount> {
  findActive(): Discount[] {
    return this.findAll().filter((d) => d.active);
  }
}