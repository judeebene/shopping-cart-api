import { Product } from './entities/product.entity';
import { ProductsRepository } from './products.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
export declare class ProductsService {
    private readonly repository;
    constructor(repository: ProductsRepository);
    create(dto: CreateProductDto): Product;
    findAll(): Product[];
    findOne(id: string): Product;
    update(id: string, dto: UpdateProductDto): Product;
    remove(id: string): void;
    reserveStock(productId: string, quantity: number): void;
    releaseStock(productId: string, quantity: number): void;
}
