import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { CacheService } from '../../cache/cache.service';
import type { HistoryRow, ProductItem, ProductsPayload } from './boe.types';

const BOE_BASE =
  'https://www.bankofengland.co.uk/boeapps/iadb/fromshowcolumns.asp';

const SERIES: Record<string, string> = {
  mortgage_2yr_fixed: 'IUMBV34',
  mortgage_3yr_fixed: 'IUMBV37',
  mortgage_5yr_fixed: 'IUMBV42',
  mortgage_variable: 'IUMBV47',
  base_rate: 'IUMABEDR',
  savings_easy_access: 'CFMJLS75',
  savings_1yr_fixed: 'CFMJLS90',
  savings_2yr_fixed: 'CFMJLS95',
};

const CATEGORY_SERIES: Record<string, string[]> = {
  mortgages: [
    'mortgage_2yr_fixed',
    'mortgage_3yr_fixed',
    'mortgage_5yr_fixed',
    'mortgage_variable',
    'base_rate',
  ],
  savings: [
    'savings_easy_access',
    'savings_1yr_fixed',
    'savings_2yr_fixed',
    'base_rate',
  ],
  rates: ['base_rate'],
};

const NAMES: Record<string, string> = {
  mortgage_2yr_fixed: '2 Year Fixed Mortgage Rate',
  mortgage_3yr_fixed: '3 Year Fixed Mortgage Rate',
  mortgage_5yr_fixed: '5 Year Fixed Mortgage Rate',
  mortgage_variable: 'Variable Mortgage Rate',
  base_rate: 'Bank Rate',
  savings_easy_access: 'Easy Access Savings Rate',
  savings_1yr_fixed: '1 Year Fixed Savings Rate',
  savings_2yr_fixed: '2 Year Fixed Savings Rate',
};

const FALLBACK_MORTGAGES: ProductItem[] = [
  { id: 'mortgage_2yr_fixed', name: NAMES.mortgage_2yr_fixed, rate: 4.62, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'mortgage_3yr_fixed', name: NAMES.mortgage_3yr_fixed, rate: 4.48, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'mortgage_5yr_fixed', name: NAMES.mortgage_5yr_fixed, rate: 4.35, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'mortgage_variable', name: NAMES.mortgage_variable, rate: 5.12, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'base_rate', name: NAMES.base_rate, rate: 4.75, unit: '%', date: '2025-12-01', source: 'fallback' },
];

const FALLBACK_SAVINGS: ProductItem[] = [
  { id: 'savings_easy_access', name: NAMES.savings_easy_access, rate: 2.85, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'savings_1yr_fixed', name: NAMES.savings_1yr_fixed, rate: 4.1, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'savings_2yr_fixed', name: NAMES.savings_2yr_fixed, rate: 3.95, unit: '%', date: '2025-12-01', source: 'fallback' },
  { id: 'base_rate', name: NAMES.base_rate, rate: 4.75, unit: '%', date: '2025-12-01', source: 'fallback' },
];

@Injectable()
export class BoeService {
  private readonly logger = new Logger(BoeService.name);

  constructor(
    private readonly http: HttpService,
    private readonly cache: CacheService,
  ) {}

  async getProducts(category: string): Promise<ProductsPayload> {
    const seriesKeys = CATEGORY_SERIES[category];
    if (!seriesKeys) {
      throw new Error(`Unknown category: ${category}`);
    }

    const cacheKey = `boe:products:${category}`;
    const cached = await this.cache.get<ProductsPayload>(cacheKey);
    if (cached) return cached;

    try {
      const history = await this.fetchCsv(seriesKeys);
      const payload: ProductsPayload = {
        category,
        products: this.latestFromHistory(history, seriesKeys),
        history: this.groupHistory(history),
        source: 'bank_of_england',
        fetchedAt: new Date().toISOString(),
      };
      await this.cache.set(cacheKey, payload, 6 * 3600);
      return payload;
    } catch (err) {
      this.logger.error(`BoE fetch failed for ${category}`, err);
      const fallback =
        category === 'mortgages' ? FALLBACK_MORTGAGES : FALLBACK_SAVINGS;
      return {
        category,
        products: fallback,
        history: {},
        source: 'fallback',
        warning: err instanceof Error ? err.message : String(err),
        fetchedAt: new Date().toISOString(),
      };
    }
  }

  private async fetchCsv(seriesKeys: string[], monthsBack = 24): Promise<HistoryRow[]> {
    const cacheKey = `boe:csv:${seriesKeys.sort().join(',')}:${monthsBack}`;
    const cached = await this.cache.get<HistoryRow[]>(cacheKey);
    if (cached) return cached;

    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - monthsBack);

    const fmt = (d: Date) =>
      d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '/');

    const codes = seriesKeys.map((k) => SERIES[k]).filter(Boolean).join(',');

    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const { data } = await firstValueFrom(
          this.http.get<string>(BOE_BASE, {
            params: {
              'csv.x': 'yes',
              Datefrom: fmt(start),
              Dateto: fmt(end),
              SeriesCodes: codes,
              CSVF: 'TN',
              UsingCodes: 'Y',
              VPD: 'Y',
              VFD: 'N',
            },
            responseType: 'text',
          }),
        );
        const rows = this.parseCsv(data, seriesKeys);
        await this.cache.set(cacheKey, rows, 6 * 3600);
        return rows;
      } catch (err) {
        lastError = err;
        this.logger.warn(`BoE attempt ${attempt + 1} failed`);
      }
    }
    throw lastError;
  }

  private parseCsv(text: string, seriesKeys: string[]): HistoryRow[] {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];

    const header = this.parseCsvLine(lines[0]);
    const codeToKey = Object.fromEntries(
      seriesKeys.map((k) => [SERIES[k], k]),
    );

    const colMap: Record<number, string> = {};
    header.forEach((col, i) => {
      for (const [code, key] of Object.entries(codeToKey)) {
        if (col.includes(code) || col.toLowerCase().includes(key.replace(/_/g, ' '))) {
          colMap[i] = key;
        }
      }
    });
    if (Object.keys(colMap).length === 0) {
      seriesKeys.forEach((key, idx) => {
        colMap[idx + 1] = key;
      });
    }

    const result: HistoryRow[] = [];
    for (let li = 1; li < lines.length; li++) {
      const row = this.parseCsvLine(lines[li]);
      if (!row[0]?.trim()) continue;
      const date = row[0].trim();
      for (const [colIdx, key] of Object.entries(colMap)) {
        const val = row[Number(colIdx)]?.trim();
        if (!val || val === 'n/a') continue;
        const rate = parseFloat(val);
        if (Number.isNaN(rate)) continue;
        result.push({ series: key, date, rate, unit: '%' });
      }
    }
    return result;
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else current += ch;
    }
    result.push(current);
    return result;
  }

  private latestFromHistory(history: HistoryRow[], seriesKeys: string[]): ProductItem[] {
    const latest = new Map<string, HistoryRow>();
    for (const row of history) latest.set(row.series, row);
    return seriesKeys
      .map((key) => latest.get(key))
      .filter((r): r is HistoryRow => !!r)
      .map((r) => ({
        id: r.series,
        name: NAMES[r.series] ?? r.series,
        rate: r.rate,
        unit: r.unit,
        date: r.date,
        source: 'bank_of_england',
      }));
  }

  private groupHistory(history: HistoryRow[]): Record<string, { date: string; rate: number }[]> {
    const grouped: Record<string, { date: string; rate: number }[]> = {};
    for (const row of history) {
      (grouped[row.series] ??= []).push({ date: row.date, rate: row.rate });
    }
    for (const key of Object.keys(grouped)) {
      grouped[key] = grouped[key]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-24);
    }
    return grouped;
  }
}
