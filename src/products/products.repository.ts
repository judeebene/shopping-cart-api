import { Injectable } from '@nestjs/common';
import { InMemoryRepository } from '../common/repositories/base.repository';
import { Product } from './entities/product.entity';

@Injectable()
export class ProductsRepository extends InMemoryRepository<Product> {}