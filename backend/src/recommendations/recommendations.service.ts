import { Injectable } from '@nestjs/common';
import { BoeService } from '../integrations/boe/boe.service';
import { ExchangeService } from '../integrations/exchange/exchange.service';
import { GeminiService } from '../integrations/gemini/gemini.service';

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly boe: BoeService,
    private readonly exchange: ExchangeService,
    private readonly gemini: GeminiService,
  ) {}

  async getRecommendations(criteria: string, category: string) {
    const products =
      category === 'exchange'
        ? await this.exchange.getProducts()
        : await this.boe.getProducts(category);

    const exchangeRates = await this.exchange.getRates();
    const marketContext = { products, exchangeRates };

    return this.gemini.recommend(marketContext, criteria);
  }
}
