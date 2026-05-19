import { Module } from '@nestjs/common';
import { BoeModule } from '../integrations/boe/boe.module';
import { ExchangeModule } from '../integrations/exchange/exchange.module';
import { GeminiModule } from '../integrations/gemini/gemini.module';
import { CompareController } from './compare.controller';
import { CompareService } from './compare.service';

@Module({
  imports: [BoeModule, ExchangeModule, GeminiModule],
  controllers: [CompareController],
  providers: [CompareService],
})
export class CompareModule {}
