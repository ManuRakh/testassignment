import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  get model(): string {
    return this.config.get('GEMINI_API_KEY') ? 'gemini-2.0-flash' : 'fallback-rules';
  }

  async compare(marketContext: object, criteria: object) {
    const prompt = `You are a UK financial products adviser. Analyse LIVE market data and user criteria.
Respond in markdown: (1) Executive summary, (2) Comparison, (3) Recommendation, (4) Risks.
Educational only, not regulated advice.

MARKET DATA:
${JSON.stringify(marketContext, null, 2)}

USER CRITERIA:
${JSON.stringify(criteria, null, 2)}`;

    const analysis = await this.generate(prompt);
    return { analysis, criteria, marketSnapshot: marketContext, model: this.model };
  }

  async recommend(marketContext: object, criteriaText: string) {
    const prompt = `You are a UK financial products adviser. Answer using LIVE market data.
Structure: Summary, Top recommendation, Alternative, Key risks. UK terms (LTV, Bank Rate). Educational only.

MARKET DATA:
${JSON.stringify(marketContext, null, 2)}

USER QUESTION:
${criteriaText}`;

    const recommendation = await this.generate(prompt);
    return {
      recommendation,
      criteria: criteriaText,
      marketSnapshot: marketContext,
      model: this.model,
    };
  }

  private async generate(prompt: string): Promise<string> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY', '');
    if (!apiKey) return this.fallback(prompt);

    try {
      const { data } = await firstValueFrom(
        this.http.post<{
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        }>(
          GEMINI_URL,
          {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
          },
          { params: { key: apiKey }, timeout: 25000 },
        ),
      );
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      return text ?? this.fallback(prompt);
    } catch (err) {
      this.logger.error('Gemini API error', err);
      return this.fallback(prompt);
    }
  }

  private fallback(prompt: string): string {
    const lower = prompt.toLowerCase();
    if (lower.includes('mortgage') || lower.includes('fixed')) {
      return (
        '**Market snapshot (offline analysis)**\n\n' +
        'With the Bank Rate around 4.75%, fixed mortgage rates for 2–5 years are often below variable rates. ' +
        'If you value payment certainty for 3–5 years, a medium-term fix may suit you. ' +
        'If you expect rates to fall or may move soon, consider a shorter fix or variable.\n\n' +
        'Compare total cost including fees and ERCs, not just the headline rate.'
      );
    }
    if (lower.includes('savings') || lower.includes('inflation')) {
      return (
        '**Savings vs inflation (offline analysis)**\n\n' +
        'Easy-access savings often lag inflation. Fixed-term accounts can improve real returns but lock up cash. ' +
        'Split between emergency easy-access and a 1–2 year fix.'
      );
    }
    return (
      '**General guidance (offline analysis)**\n\n' +
      'Verify providers on the FCA register, compare total cost including fees, and match products to your time horizon.'
    );
  }
}
