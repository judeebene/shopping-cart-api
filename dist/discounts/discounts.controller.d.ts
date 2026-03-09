import { DiscountsService } from './discounts.service';
import { CreateDiscountDto } from './dto/create-discount.dto';
import { UpdateDiscountDto } from './dto/update-discount.dto';
export declare class DiscountsController {
    private readonly discountsService;
    constructor(discountsService: DiscountsService);
    create(dto: CreateDiscountDto): import("./entities/discount.entity").Discount;
    findAll(): import("./entities/discount.entity").Discount[];
    findOne(id: string): import("./entities/discount.entity").Discount;
    update(id: string, dto: UpdateDiscountDto): import("./entities/discount.entity").Discount;
}
