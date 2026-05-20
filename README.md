# UK Financial Products Comparison Platform

Serverless platform for UK consumers to compare financial products using **live Bank of England** rates, **exchangerate.host** FX data, and **Google Gemini** analysis — **NestJS** API on AWS Lambda, **React** dashboard on S3/CloudFront.

## Assignment checklist

| Requirement | Status |
|-------------|--------|
| AWS Lambda + API Gateway | ✅ Single Lambda, NestJS via `serverless-express` |
| DynamoDB cache (TTL) | ✅ `CacheTable`, 1–6h TTL per source |
| CloudWatch logging | ✅ Lambda logs + JSON `HTTP` interceptor |
| Gemini AI | ✅ Live API + rule-based fallback |
| 2+ external data sources | ✅ BoE (live) + exchangerate.host (live, fallback) |
| `GET /products/{category}` | ✅ |
| `POST /compare` | ✅ |
| `GET /recommendations?criteria=` | ✅ |
| React dashboard (table, chart, form, AI) | ✅ |
| SAM IaC | ✅ `template.yaml` |
| Unit tests + CI | ✅ Jest + GitHub Actions |
| Leadership section | ✅ Below |

## Architecture

```
┌──────────────────┐     ┌─────────────────┐     ┌──────────────────────────┐
│ React (Vite)     │────▶│ API Gateway     │────▶│ Lambda (Node 20)         │
│ S3 + CloudFront  │     │ REST /Prod/*    │     │ NestJS + serverless-express│
└──────────────────┘     └─────────────────┘     └────────────┬─────────────┘
                                                                │
     ┌──────────────────────────────────────────────────────────┼────────────┐
     ▼                          ▼                          ▼                 ▼
 DynamoDB (TTL)          Bank of England CSV API      exchangerate.host    Gemini API
```

### Why NestJS and TanStack Query? (non-default choices)

- **NestJS on Lambda** — Assignment allows one Lambda with route handlers; Nest gives modules, DTO validation, and testable services without splitting into many functions. Trade-off: slightly larger cold start vs. a 50-line handler.
- **TanStack Query** — Caches product fetches client-side and handles loading/error for compare mutations; simpler than wiring `useEffect` + global state for the same behaviour.

## Prerequisites

- Node.js **20+**
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) + AWS CLI (for deploy)
- [Google AI Studio](https://aistudio.google.com/) API key (free, no card)

## Quick start (local) — recommended for reviewers

### 1. API (NestJS)

```bash
cd backend
cp .env.example .env
# Set GEMINI_API_KEY=... (required for live AI)
# EXCHANGE_API_KEY=  (optional)
# CACHE_TABLE=       (leave empty locally — cache disabled)

npm install
npm run start:dev
# Default http://localhost:3000 (or PORT in .env, e.g. 3333)
```

### 2. Dashboard (React)

```bash
cd frontend
npm install
npm run dev
# http://localhost:5173 — proxies /api → backend (see vite.config.ts port)
```

If API runs on **3333**, `frontend/vite.config.ts` already targets `http://127.0.0.1:3333`.

### 3. Smoke test

```bash
curl -s http://localhost:3000/products/mortgages | head -c 400

curl -s -X POST http://localhost:3000/compare \
  -H "Content-Type: application/json" \
  -d '{"category":"mortgages","amount":200000,"ltv":75,"termYears":5,"preference":"Remortgaging, 75% LTV"}' | head -c 400

curl -s "http://localhost:3000/recommendations?criteria=Should+I+fix+my+mortgage&category=mortgages" | head -c 400
```

### SAM local (Lambda + API Gateway simulation)

```bash
cp env.json.example env.json
# Edit GEMINI_API_KEY in env.json

cd backend && npm install && npm run build && cd ..
sam build
sam local start-api --env-vars env.json
# http://127.0.0.1:3000
```

## Deploy to AWS

```bash
cd backend && npm ci && npm run build && cd ..
sam build
sam deploy --guided
# Stack name: uk-finance-compare
# Parameter GeminiApiKey: your key

chmod +x scripts/deploy-frontend.sh
./scripts/deploy-frontend.sh uk-finance-compare
```

Outputs: **ApiUrl**, **FrontendUrl** (CloudFront), **FrontendBucketName**.

Point the built SPA at the API via `VITE_API_URL` (set automatically by deploy script).

## API documentation

Base URL (local): `http://localhost:3000`  
Base URL (AWS): `https://{api-id}.execute-api.{region}.amazonaws.com/Prod`

### `GET /products/{category}`

**Categories:** `mortgages` | `savings` | `exchange` | `rates`

**Example:** `GET /products/mortgages`

**Response (200):**

```json
{
  "category": "mortgages",
  "products": [
    {
      "id": "mortgage_2yr_fixed",
      "name": "2 Year Fixed Mortgage Rate",
      "rate": 4.62,
      "unit": "%",
      "date": "01 Dec 25",
      "source": "bank_of_england"
    }
  ],
  "history": {
    "mortgage_2yr_fixed": [{ "date": "01 Jan 25", "rate": 4.8 }]
  },
  "source": "bank_of_england",
  "fetchedAt": "2026-05-19T12:00:00.000Z"
}
```

**Errors:** `400` invalid category · `502` upstream failure (may include `fallback` data)

---

### `POST /compare`

**Body:**

```json
{
  "category": "mortgages",
  "amount": 200000,
  "ltv": 75,
  "termYears": 5,
  "preference": "Looking to remortgage, prefer payment certainty"
}
```

**Response (200):**

```json
{
  "analysis": "## Executive summary\n\n...",
  "criteria": { "category": "mortgages", "amount": 200000 },
  "marketSnapshot": { "products": {}, "exchangeRates": {} },
  "model": "gemini-2.0-flash"
}
```

Feeds **live** BoE + FX JSON into Gemini. Without `GEMINI_API_KEY`, returns `fallback-rules` text.

---

### `GET /recommendations?criteria=...&category=mortgages`

**Example:**  
`/recommendations?criteria=How%20do%20savings%20rates%20compare%20to%20inflation%3F&category=savings`

**Response (200):**

```json
{
  "recommendation": "**Summary** ...",
  "criteria": "How do savings rates compare to inflation?",
  "marketSnapshot": {},
  "model": "gemini-2.0-flash"
}
```

## Environment variables

| Variable | Local | Lambda (SAM) |
|----------|-------|----------------|
| `GEMINI_API_KEY` | `.env` | Parameter / `env.json` |
| `EXCHANGE_API_KEY` | Optional | Optional |
| `CACHE_TABLE` | Empty = no cache | Auto from stack |
| `PORT` | Default `3000` | N/A |

## Data sources

| Source | Auth | Cache TTL | Fallback |
|--------|------|-----------|----------|
| [Bank of England IADB](https://www.bankofengland.co.uk/boeapps/database/) | None | 6h | Static UK rates if CSV unreachable |
| [exchangerate.host](https://exchangerate.host/) | Optional key | 1h | Static GBP crosses |

**Retries:** 3 attempts per upstream call in services.

## Caching strategy

- DynamoDB partition key `pk`, attribute `ttl` (epoch seconds).
- BoE product payloads: **6 hours** · FX: **1 hour**.
- Local dev without `CACHE_TABLE`: in-memory bypass (no DynamoDB required).

## Monitoring (CloudWatch)

- Lambda automatically ships `stdout`/`stderr` to **CloudWatch Logs** (`/aws/lambda/{stack}-ApiFunction-*`).
- Nest `LoggingInterceptor` emits JSON lines: `method`, `path`, `durationMs` for each request.

## Project structure

```
backend/          NestJS (products, compare, recommendations, integrations)
frontend/         React + Vite + TanStack Query + Recharts
template.yaml     SAM (Lambda, API Gateway, DynamoDB, S3, CloudFront)
scripts/          deploy-frontend.sh
.github/workflows/ci.yml
```

## Demo without AWS deploy

See **[DEMO.md](./DEMO.md)** — step-by-step user journey for reviewers.

## Infrastructure cost estimate (bonus)

Rough **eu-west-2**, within free tier for take-home traffic:

| Service | Assumption | ~Monthly |
|---------|------------|----------|
| Lambda | 10k requests, 512MB, 200ms avg | $0 (free tier) |
| API Gateway | 10k calls | $0 (12-mo free tier) |
| DynamoDB | Pay-per-request, minimal | &lt; $1 |
| S3 + CloudFront | Low static traffic | &lt; $1 |
| **Total lab usage** | | **~$0–2** |

At **100k MAU** scale: estimate $15–40/mo API + Lambda, plus Gemini API costs billed by Google.

---

## Leadership & architecture

### 1. Trade-offs

I kept the assignment’s **single-Lambda** pattern but implemented it with **NestJS** and `@vendia/serverless-express` instead of raw handlers. That buys structured modules, DTO validation with `class-validator`, and unit-testable services at the cost of a larger deployment package and slightly colder cold starts. For a 4-hour take-home that reviewers must extend in interview, that trade-off is intentional.

**DynamoDB** was chosen over S3 for cache because TTL is native, reads are fast for small JSON blobs, and IAM in SAM is one policy line. I sacrificed immediate consistency (stale rates up to 6h for BoE) to protect the public BoE endpoint and reduce latency on repeat dashboard loads.

**Gemini via AI Studio** instead of Bedrock avoids AWS billing setup for candidates and reviewers; the sacrifice is no VPC-native private integration and a second vendor for secrets rotation in production.

The **React SPA on S3/CloudFront** separates static assets from API CORS concerns; the cost is an extra deploy step (`deploy-frontend.sh`) versus serving HTML from API Gateway.

### 2. Team planning (3 developers, 2 weeks)

**Week 1 — foundations**

| Dev | Focus |
|-----|--------|
| A | SAM template, DynamoDB cache, BoE + exchange clients, `GET /products` |
| B | Gemini service, `POST /compare`, `GET /recommendations`, DTOs, error filter |
| C | React shell, category tabs, rates table, Vite proxy, TanStack Query |

**Week 2 — integration & ship**

| Dev | Focus |
|-----|--------|
| A | CloudWatch logging, SAM local e2e, deploy docs |
| B | Jest coverage, retry/fallback hardening, API examples in README |
| C | Recharts trends, compare form, AI markdown panel, CloudFront deploy |

Daily 15-min stand-up; shared OpenAPI sketch; PRs require green CI. **Definition of done:** README deploy path works on a clean machine, all three endpoints return 200 with sample curls, dashboard completes “fix my mortgage” journey.

### 3. Production readiness

Before real users: move secrets to **AWS Secrets Manager**; add **Cognito** or API keys on Gateway; **WAF** on CloudFront; structured correlation IDs in logs; **X-Ray** tracing; rate limiting (API Gateway usage plans); legal disclaimers (FCA, not advice); PITR on DynamoDB; alarms on 5xx rate and p99 latency; contract tests with recorded BoE CSV fixtures; pen-test CORS and injection on DTOs.

### 4. If I had more time

- **ONS CPI** series overlaid on savings chart (“real return vs inflation”).
- **FCA Register** search for provider verification (documented as &gt;30 min registration → fallback in assignment terms).
- **Cognito** saved profiles and comparison history.
- **GitHub Actions** deploy to AWS on merge.
- Optional **Bedrock** adapter behind the same `GeminiService` interface for enterprise AWS-only deployments.

---

## License

MIT — FTCO home assignment.
