# Demo walkthrough (local)

Use this if you cannot access a deployed AWS URL.

## Setup (5 min)

1. `cd backend && cp .env.example .env` — add `GEMINI_API_KEY`
2. `npm install && npm run start:dev`
3. New terminal: `cd frontend && npm install && npm run dev`
4. Open **http://localhost:5173**

## User journey: “Should I fix my mortgage?”

1. **Mortgages** tab — table loads BoE rates (2yr/3yr/5yr fixed, variable, Bank Rate).
2. **Rate trends** chart — historical series when BoE returns history.
3. Sidebar — Amount `200000`, LTV `75`, Term `5`, notes “Looking to remortgage”.
4. **Compare with AI** — markdown analysis (fixed vs variable) using live rates in context.
5. Ask: *“Should I go for a fixed or variable rate mortgage right now?”* → **Get recommendation**.

## User journey: Savings vs inflation

1. Switch to **Savings** tab.
2. Ask AI: *“How do current savings rates compare to inflation?”*
3. **Get recommendation** — Gemini uses easy-access and fixed savings rates from BoE.

## API-only check (optional)

```bash
curl http://localhost:3000/products/savings
curl http://localhost:3000/products/exchange
```

## Screenshots for submission

Capture: (1) mortgages table + chart, (2) AI insights after compare, (3) network tab showing `/api/products/mortgages` 200.
