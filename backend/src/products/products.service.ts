import { BadRequestException, Injectable } from '@nestjs/common';
import { BoeService } from '../integrations/boe/boe.service';
import { ExchangeService } from '../integrations/exchange/exchange.service';

const VALID = new Set(['mortgages', 'savings', 'exchange', 'rates']);

@Injectable()
export class ProductsService {
  constructor(
    private readonly boe: BoeService,
    private readonly exchange: ExchangeService,
  ) {}

  async getByCategory(category: string) {
    const cat = category.toLowerCase().trim();
    if (!VALID.has(cat)) {
      throw new BadRequestException(
        `Invalid category. Use one of: ${[...VALID].join(', ')}`,
      );
    }
    if (cat === 'exchange') return this.exchange.getProducts();
    return this.boe.getProducts(cat);
  }
}
