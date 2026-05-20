import { Test, TestingModule } from '@nestjs/testing';
import { BoeService } from '../integrations/boe/boe.service';
import { ExchangeService } from '../integrations/exchange/exchange.service';
import { GeminiService } from '../integrations/gemini/gemini.service';
import { CompareService } from './compare.service';

describe('CompareService', () => {
  let service: CompareService;
  const gemini = {
    compare: jest.fn().mockResolvedValue({ analysis: 'ok', model: 'test' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompareService,
        {
          provide: BoeService,
          useValue: {
            getProducts: jest.fn().mockResolvedValue({ category: 'mortgages', products: [] }),
          },
        },
        {
          provide: ExchangeService,
          useValue: {
            getRates: jest.fn().mockResolvedValue({ base: 'GBP', rates: {} }),
          },
        },
        { provide: GeminiService, useValue: gemini },
      ],
    }).compile();

    service = module.get(CompareService);
  });

  it('calls Gemini with market context', async () => {
    await service.compare({
      category: 'mortgages',
      amount: 200000,
      ltv: 75,
    });
    expect(gemini.compare).toHaveBeenCalled();
  });
});
