import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { GeminiService } from './gemini.service';

describe('GeminiService', () => {
  let service: GeminiService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GeminiService,
        {
          provide: HttpService,
          useValue: { post: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('') },
        },
      ],
    }).compile();

    service = module.get(GeminiService);
  });

  it('uses fallback when no API key', async () => {
    const text = await service.compare(
      { products: [] },
      { category: 'mortgages' },
    );
    expect(text.analysis).toContain('offline');
    expect(text.model).toBe('fallback-rules');
  });
});
