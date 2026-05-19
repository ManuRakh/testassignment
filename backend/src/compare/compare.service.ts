import { Injectable } from '@nestjs/common';
import { BoeService } from '../integrations/boe/boe.service';
import { ExchangeService } from '../integrations/exchange/exchange.service';
import { GeminiService } from '../integrations/gemini/gemini.service';
import { CompareDto } from './dto/compare.dto';

@Injectable()
export class CompareService {
  constructor(
    private readonly boe: BoeService,
    private readonly exchange: ExchangeService,
    private readonly gemini: GeminiService,
  ) {}

  async compare(dto: CompareDto) {
    const products =
      dto.category === 'exchange'
        ? await this.exchange.getProducts()
        : await this.boe.getProducts(dto.category);

    const exchangeRates = await this.exchange.getRates();

    const marketContext = {
      products,
      exchangeRates,
      user: dto,
    };

    return this.gemini.compare(marketContext, dto);
  }
}
