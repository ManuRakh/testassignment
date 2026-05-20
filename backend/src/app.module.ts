import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CompareModule } from './compare/compare.module';
import { CacheModule } from './cache/cache.module';
import { CommonModule } from './common/common.module';
import { ProductsModule } from './products/products.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { BoeModule } from './integrations/boe/boe.module';
import { ExchangeModule } from './integrations/exchange/exchange.module';
import { GeminiModule } from './integrations/gemini/gemini.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    CommonModule,
    HttpModule.register({ timeout: 15000 }),
    CacheModule,
    BoeModule,
    ExchangeModule,
    GeminiModule,
    ProductsModule,
    CompareModule,
    RecommendationsModule,
  ],
})
export class AppModule {}
