import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { CacheService } from '../../cache/cache.service';
import type { ProductItem } from '../boe/boe.types';

const EXCHANGE_URL = 'https://api.exchangerate.host/latest';

const FALLBACK_RATES: Record<string, number> = {
  USD: 1.27,
  EUR: 1.17,
  CHF: 1.12,
  JPY: 189.5,
  AUD: 1.94,
  CAD: 1.74,
};

export type ExchangePayload = {
  base: string;
  rates: Record<string, number>;
  date: string;
  source: string;
  warning?: string;
  fetchedAt: string;
};

@Injectable()
export class ExchangeService {
  private readonly logger = new Logger(ExchangeService.name);

  constructor(
    private readonly http: HttpService,
    private readonly cache: CacheService,
    private readonly config: ConfigService,
  ) {}

  async getRates(base = 'GBP'): Promise<ExchangePayload> {
    const cacheKey = `exchange:${base}`;
    const cached = await this.cache.get<ExchangePayload>(cacheKey);
    if (cached) return cached;

    const apiKey = this.config.get<string>('EXCHANGE_API_KEY', '');
    const params: Record<string, string> = { base };
    if (apiKey) params.access_key = apiKey;

    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const { data } = await firstValueFrom(
          this.http.get<{ success?: boolean; rates?: Record<string, number>; date?: string; error?: string }>(
            EXCHANGE_URL,
            { params },
          ),
        );
        const rates = data.rates ?? {};
        if (!Object.keys(rates).length) {
          throw new Error(data.error ?? 'Empty rates response');
        }
        const payload: ExchangePayload = {
          base,
          rates: Object.fromEntries(
            Object.entries(rates)
              .filter(([k]) => k !== base)
              .map(([k, v]) => [k, Math.round(v * 10000) / 10000]),
          ),
          date: data.date ?? new Date().toISOString().slice(0, 10),
          source: 'exchangerate.host',
          fetchedAt: new Date().toISOString(),
        };
        await this.cache.set(cacheKey, payload, 3600);
        return payload;
      } catch (err) {
        lastError = err;
        this.logger.warn(`Exchange attempt ${attempt + 1} failed`);
      }
    }

    return {
      base,
      rates: FALLBACK_RATES,
      date: new Date().toISOString().slice(0, 10),
      source: 'fallback',
      warning: lastError instanceof Error ? lastError.message : String(lastError),
      fetchedAt: new Date().toISOString(),
    };
  }

  async getProducts() {
    const data = await this.getRates('GBP');
    const products: ProductItem[] = Object.entries(data.rates)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 12)
      .map(([code, rate]) => ({
        id: `fx_${code.toLowerCase()}`,
        name: `GBP/${code}`,
        rate,
        unit: `${code} per GBP`,
        date: data.date,
        source: data.source,
      }));

    return {
      category: 'exchange',
      products,
      history: {},
      rates: data.rates,
      base: data.base,
      source: data.source,
      warning: data.warning,
      fetchedAt: data.fetchedAt,
    };
  }
}
