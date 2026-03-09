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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductsService = void 0;
const common_1 = require("@nestjs/common");
const domain_exceptions_1 = require("../common/exceptions/domain.exceptions");
const uuid_1 = require("uuid");
const products_repository_1 = require("./products.repository");
let ProductsService = class ProductsService {
    repository;
    constructor(repository) {
        this.repository = repository;
    }
    create(dto) {
        const product = {
            id: (0, uuid_1.v4)(),
            name: dto.name.trim(),
            description: dto.description?.trim() ?? '',
            price: dto.price,
            stock: dto.stock,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        return this.repository.create(product);
    }
    findAll() {
        return this.repository.findAll();
    }
    findOne(id) {
        const product = this.repository.findById(id);
        if (!product) {
            throw new common_1.NotFoundException(`Product ${id} not found`);
        }
        return product;
    }
    update(id, dto) {
        this.findOne(id);
        const sanitized = { ...dto, updatedAt: new Date() };
        if (dto.name !== undefined)
            sanitized.name = dto.name.trim();
        if (dto.description !== undefined)
            sanitized.description = dto.description.trim();
        const updated = this.repository.update(id, sanitized);
        return updated;
    }
    remove(id) {
        this.findOne(id);
        this.repository.delete(id);
    }
    reserveStock(productId, quantity) {
        const product = this.findOne(productId);
        if (product.stock < quantity) {
            throw new domain_exceptions_1.InsufficientStockException(product.name, quantity, product.stock);
        }
        this.repository.update(productId, { stock: product.stock - quantity });
    }
    releaseStock(productId, quantity) {
        const product = this.repository.findById(productId);
        if (product) {
            this.repository.update(productId, { stock: product.stock + quantity });
        }
    }
};
exports.ProductsService = ProductsService;
exports.ProductsService = ProductsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [products_repository_1.ProductsRepository])
], ProductsService);
//# sourceMappingURL=products.service.js.map