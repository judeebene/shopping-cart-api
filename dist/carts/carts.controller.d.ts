import { CartsService } from './carts.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
export declare class CartsController {
    private readonly cartsService;
    constructor(cartsService: CartsService);
    create(): import("./entities/cart.entity").Cart;
    getDetails(id: string): import("./carts.service").CartDetails;
    addItem(id: string, dto: AddCartItemDto): import("./carts.service").CartDetails;
    updateItem(id: string, productId: string, dto: UpdateCartItemDto): import("./carts.service").CartDetails;
    removeItem(id: string, productId: string): void;
    checkout(id: string): import("./carts.service").CheckoutSummary;
}
