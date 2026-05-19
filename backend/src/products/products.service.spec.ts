import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BoeService } from '../integrations/boe/boe.service';
import { ExchangeService } from '../integrations/exchange/exchange.service';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: BoeService,
          useValue: {
            getProducts: jest.fn().mockResolvedValue({ category: 'mortgages', products: [] }),
          },
        },
        {
          provide: ExchangeService,
          useValue: {
            getProducts: jest.fn().mockResolvedValue({ category: 'exchange', products: [] }),
          },
        },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('rejects invalid category', async () => {
    await expect(service.getByCategory('crypto')).rejects.toThrow(BadRequestException);
  });
});
