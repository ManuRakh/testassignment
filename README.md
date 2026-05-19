# UK Financial Products Comparison Platform

Serverless **NestJS** API + **React** dashboard for comparing UK financial products. Live **Bank of England** rates, **exchangerate.host** FX data, **Gemini** AI analysis — deployed on AWS Lambda, API Gateway, DynamoDB, S3, and CloudFront.

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────────────┐
│  React (Vite)   │────▶│  API Gateway     │────▶│  Lambda + NestJS        │
│  S3 + CloudFront│     │  REST API        │     │  @vendia/serverless-express│
└─────────────────┘     └──────────────────┘     └───────────┬─────────────┘
                                                               │
         ┌─────────────────────────────────────────────────────┼──────────────┐
         ▼                     ▼                     ▼                        ▼
  DynamoDB (cache)    Bank of England API    exchangerate.host          Gemini API
```

| Layer | Stack |
|-------|--------|
| Backend | **NestJS** (modules, DTOs, `class-validator`, `@nestjs/axios`) |
| Frontend | **React** + Vite + **TanStack Query** + Recharts |
| IaC | AWS SAM (`template.yaml`) |
| Runtime | Node.js 20 on Lambda |

## Prerequisites

- Node.js 20+
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- AWS CLI (for deploy)
- [Google AI Studio](https://aistudio.google.com/) API key (free)

## Quick start (local)

### 1. Backend (NestJS)

```bash
cd backend
cp .env.example .env
# Add GEMINI_API_KEY to .env

npm install
npm run start:dev
# API at http://localhost:3000
```

### 2. Frontend (React)

```bash
cd frontend
npm install
npm run dev
# Dashboard at http://localhost:5173 (proxies /api → :3000)
```

### 3. Test API

```bash
curl http://localhost:3000/products/mortgages

curl -X POST http://localhost:3000/compare \
  -H "Content-Type: application/json" \
  -d '{"category":"mortgages","amount":200000,"ltv":75,"termYears":5,"preference":"Remortgaging"}'

curl "http://localhost:3000/recommendations?criteria=Should+I+fix+my+mortgage&category=mortgages"
```

### SAM local (Lambda simulation)

```bash
cp env.json.example env.json
# Add GEMINI_API_KEY

cd backend && npm install && npm run build && cd ..
sam build
sam local start-api --env-vars env.json
# API at http://127.0.0.1:3000
```

## Deploy to AWS

```bash
cd backend && npm ci && npm run build && cd ..
sam build
sam deploy --guided
# Provide GeminiApiKey when prompted

chmod +x scripts/deploy-frontend.sh
./scripts/deploy-frontend.sh uk-finance-compare
```

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/products/:category` | Rates for `mortgages`, `savings`, `exchange`, `rates` |
| `POST` | `/compare` | AI comparison (JSON body with `category`, `amount`, `ltv`, etc.) |
| `GET` | `/recommendations?criteria=...&category=...` | AI recommendation |

## Project structure

```
├── backend/                 # NestJS API
│   ├── src/
│   │   ├── main.ts          # Local dev entry
│   │   ├── lambda.ts        # AWS Lambda entry
│   │   ├── products/
│   │   ├── compare/
│   │   ├── recommendations/
│   │   └── integrations/    # BoE, exchange, Gemini
│   └── package.json
├── frontend/                # React + Vite
├── template.yaml            # SAM
└── README.md
```

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes (for live AI) | Google AI Studio |
| `EXCHANGE_API_KEY` | No | exchangerate.host |
| `CACHE_TABLE` | Deploy only | DynamoDB table (set by SAM) |
| `PORT` | Local | Default `3000` |

## Leadership & architecture

### Trade-offs

**NestJS on a single Lambda** via `serverless-express` keeps the assignment’s serverless requirement while using a structured backend (modules, DTOs, DI) instead of ad-hoc route handlers. Trade-off: cold starts are slightly heavier than a minimal handler, but maintainability wins for a take-home.

**TanStack Query on the frontend** centralizes loading/error/cache for product fetches — better UX than manual `useEffect` fetches.

**Gemini over Bedrock** — free tier, zero credit card for reviewers.

### Team planning (3 devs, 2 weeks)

- **Dev A:** Nest modules, BoE/exchange integrations, DynamoDB cache, SAM template  
- **Dev B:** Compare + recommendations + Gemini service, API tests  
- **Dev C:** React dashboard, charts, TanStack Query, deploy scripts  

Week 2: integration, README, demo, production-hardening checklist.

### Production readiness

Secrets Manager, Cognito, WAF, structured logging, X-Ray, contract tests, rate limiting, FCA disclaimers, PITR on DynamoDB.

### If I had more time

ONS inflation overlay, FCA Register integration, saved user profiles, CI deploy to AWS, cost estimator.

## License

MIT — FTCO home assignment submission.
