import { Controller, Get, Post, Patch, Delete, Param, Body, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CartsService } from './carts.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@ApiTags('Carts')
@Controller('carts')
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new shopping cart' })
  @ApiResponse({ status: 201, description: 'Empty cart created with ACTIVE status' })
  create() {
    return this.cartsService.create();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get cart details with calculated totals and discounts' })
  @ApiParam({ name: 'id', description: 'Cart UUID' })
  @ApiResponse({ status: 200, description: 'Cart details with items, subtotal, discounts, and total' })
  @ApiResponse({ status: 404, description: 'Cart not found' })
  @ApiResponse({ status: 410, description: 'Cart has expired' })
  getDetails(@Param('id') id: string) {
    return this.cartsService.getDetails(id);
  }

  @Post(':id/items')
  @ApiOperation({ summary: 'Add an item to the cart (reserves stock immediately)' })
  @ApiParam({ name: 'id', description: 'Cart UUID' })
  @ApiResponse({ status: 201, description: 'Item added, stock reserved. Returns updated cart details' })
  @ApiResponse({ status: 400, description: 'Insufficient stock or invalid request' })
  @ApiResponse({ status: 404, description: 'Cart or product not found' })
  addItem(@Param('id') id: string, @Body() dto: AddCartItemDto) {
    return this.cartsService.addItem(id, dto);
  }

  @Patch(':id/items/:productId')
  @ApiOperation({ summary: 'Update item quantity in cart (adjusts stock reservation)' })
  @ApiParam({ name: 'id', description: 'Cart UUID' })
  @ApiParam({ name: 'productId', description: 'Product UUID of the item to update' })
  @ApiResponse({ status: 200, description: 'Quantity updated. Returns updated cart details' })
  @ApiResponse({ status: 400, description: 'Insufficient stock' })
  @ApiResponse({ status: 404, description: 'Cart or item not found' })
  updateItem(
    @Param('id') id: string,
    @Param('productId') productId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartsService.updateItem(id, productId, dto);
  }

  @Delete(':id/items/:productId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove an item from the cart (releases reserved stock)' })
  @ApiParam({ name: 'id', description: 'Cart UUID' })
  @ApiParam({ name: 'productId', description: 'Product UUID of the item to remove' })
  @ApiResponse({ status: 204, description: 'Item removed, stock released' })
  @ApiResponse({ status: 404, description: 'Cart or item not found' })
  removeItem(@Param('id') id: string, @Param('productId') productId: string): void {
    this.cartsService.removeItem(id, productId);
  }

  @Post(':id/checkout')
  @ApiOperation({ summary: 'Checkout cart — applies discounts, finalizes purchase' })
  @ApiParam({ name: 'id', description: 'Cart UUID' })
  @ApiResponse({ status: 201, description: 'Purchase summary with items, discounts applied, subtotal, and total' })
  @ApiResponse({ status: 400, description: 'Cart is empty, expired, or already checked out' })
  @ApiResponse({ status: 409, description: 'Insufficient stock — returns shortages with available quantities' })
  checkout(@Param('id') id: string) {
    return this.cartsService.checkout(id);
  }
}
