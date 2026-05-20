---
name: uk-finance-sam-deploy
description: Deploys UK Finance Compare to AWS with SAM and frontend S3 sync. Use when user asks to deploy, sam build, sam deploy, CloudFront, or production AWS setup for this project.
---

# SAM Deploy Workflow

1. `cp env.json.example env.json` — set `GEMINI_API_KEY` under `ApiFunction`
2. `cd backend && npm ci && npm run build && cd ..`
3. `sam build`
4. `sam deploy --guided` — stack `uk-finance-compare`, region `eu-west-2`, parameter `GeminiApiKey`
5. `chmod +x scripts/deploy-frontend.sh && ./scripts/deploy-frontend.sh uk-finance-compare`

## Outputs

- `ApiUrl` — set as `VITE_API_URL` for frontend build
- `FrontendUrl` — CloudFront dashboard
- `CacheTableName` — auto-injected into Lambda as `CACHE_TABLE`

## SAM local

```bash
sam local start-api --env-vars env.json
```

Same routes as production under `http://127.0.0.1:3000`.
