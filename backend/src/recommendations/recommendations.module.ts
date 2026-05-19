import { Module } from '@nestjs/common';
import { BoeModule } from '../integrations/boe/boe.module';
import { ExchangeModule } from '../integrations/exchange/exchange.module';
import { GeminiModule } from '../integrations/gemini/gemini.module';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsService } from './recommendations.service';

@Module({
  imports: [BoeModule, ExchangeModule, GeminiModule],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
})
export class RecommendationsModule {}
