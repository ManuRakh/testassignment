---
name: uk-finance-assignment
description: Implements and reviews the FTCO UK Financial Products Comparison Platform (NestJS Lambda, React, BoE, exchange rates, Gemini, SAM). Use when working on this repo, the home assignment, financial compare features, or AWS serverless deploy for uk-finance-compare.
---

# UK Finance Assignment Skill

## Assignment checklist

- [ ] Lambda + API Gateway + DynamoDB cache + CloudWatch logs
- [ ] Gemini AI with real market data in prompts
- [ ] BoE + second source (exchangerate.host) live, documented fallback
- [ ] Three REST endpoints implemented
- [ ] React: table, chart, form, AI insights
- [ ] SAM `template.yaml` + README deploy steps + leadership section

## Verify locally

```bash
cd backend && npm test && npm run start:dev
cd frontend && npm run build && npm run dev
```

```bash
curl http://localhost:3000/products/mortgages
```

## Key paths

| Area | Path |
|------|------|
| Lambda entry | `backend/src/lambda.ts` |
| Nest modules | `backend/src/products`, `compare`, `recommendations` |
| Integrations | `backend/src/integrations/{boe,exchange,gemini}` |
| SAM | `template.yaml` |
| Demo script | `DEMO.md` |

## Non-goals

- Multiple Lambdas per route
- Bedrock (unless user opts in and documents why)
- Committing secrets
