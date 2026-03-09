"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const carts_service_1 = require("./carts.service");
const add_cart_item_dto_1 = require("./dto/add-cart-item.dto");
const update_cart_item_dto_1 = require("./dto/update-cart-item.dto");
let CartsController = class CartsController {
    cartsService;
    constructor(cartsService) {
        this.cartsService = cartsService;
    }
    create() {
        return this.cartsService.create();
    }
    getDetails(id) {
        return this.cartsService.getDetails(id);
    }
    addItem(id, dto) {
        return this.cartsService.addItem(id, dto);
    }
    updateItem(id, productId, dto) {
        return this.cartsService.updateItem(id, productId, dto);
    }
    removeItem(id, productId) {
        this.cartsService.removeItem(id, productId);
    }
    checkout(id) {
        return this.cartsService.checkout(id);
    }
};
exports.CartsController = CartsController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new shopping cart' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Empty cart created with ACTIVE status' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CartsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get cart details with calculated totals and discounts' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Cart UUID' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Cart details with items, subtotal, discounts, and total' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Cart not found' }),
    (0, swagger_1.ApiResponse)({ status: 410, description: 'Cart has expired' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CartsController.prototype, "getDetails", null);
__decorate([
    (0, common_1.Post)(':id/items'),
    (0, swagger_1.ApiOperation)({ summary: 'Add an item to the cart (reserves stock immediately)' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Cart UUID' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Item added, stock reserved. Returns updated cart details' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Insufficient stock or invalid request' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Cart or product not found' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, add_cart_item_dto_1.AddCartItemDto]),
    __metadata("design:returntype", void 0)
], CartsController.prototype, "addItem", null);
__decorate([
    (0, common_1.Patch)(':id/items/:productId'),
    (0, swagger_1.ApiOperation)({ summary: 'Update item quantity in cart (adjusts stock reservation)' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Cart UUID' }),
    (0, swagger_1.ApiParam)({ name: 'productId', description: 'Product UUID of the item to update' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Quantity updated. Returns updated cart details' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Insufficient stock' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Cart or item not found' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('productId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_cart_item_dto_1.UpdateCartItemDto]),
    __metadata("design:returntype", void 0)
], CartsController.prototype, "updateItem", null);
__decorate([
    (0, common_1.Delete)(':id/items/:productId'),
    (0, common_1.HttpCode)(204),
    (0, swagger_1.ApiOperation)({ summary: 'Remove an item from the cart (releases reserved stock)' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Cart UUID' }),
    (0, swagger_1.ApiParam)({ name: 'productId', description: 'Product UUID of the item to remove' }),
    (0, swagger_1.ApiResponse)({ status: 204, description: 'Item removed, stock released' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Cart or item not found' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('productId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], CartsController.prototype, "removeItem", null);
__decorate([
    (0, common_1.Post)(':id/checkout'),
    (0, swagger_1.ApiOperation)({ summary: 'Checkout cart — applies discounts, finalizes purchase' }),
    (0, swagger_1.ApiParam)({ name: 'id', description: 'Cart UUID' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Purchase summary with items, discounts applied, subtotal, and total' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Cart is empty, expired, or already checked out' }),
    (0, swagger_1.ApiResponse)({ status: 409, description: 'Insufficient stock — returns shortages with available quantities' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CartsController.prototype, "checkout", null);
exports.CartsController = CartsController = __decorate([
    (0, swagger_1.ApiTags)('Carts'),
    (0, common_1.Controller)('carts'),
    __metadata("design:paramtypes", [carts_service_1.CartsService])
], CartsController);
//# sourceMappingURL=carts.controller.js.map