import { Module } from '@nestjs/common';
import { BoeModule } from '../integrations/boe/boe.module';
import { ExchangeModule } from '../integrations/exchange/exchange.module';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [BoeModule, ExchangeModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
