import { Module } from '@nestjs/common';
import { ProductsModule } from './products/products.module';
import { CartsModule } from './carts/carts.module';
import { DiscountsModule } from './discounts/discounts.module';

@Module({
  imports: [ProductsModule, CartsModule, DiscountsModule],
})
export class AppModule {}