#!/usr/bin/env bash
set -euo pipefail

STACK_NAME="${1:-uk-finance-compare}"
REGION="${AWS_REGION:-eu-west-2}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

BUCKET=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" \
  --output text)

FRONTEND_DOMAIN=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendUrl'].OutputValue" \
  --output text)

API_URL=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" \
  --output text)

echo "Building frontend → API $API_URL"
cd "$ROOT/frontend"
VITE_API_URL="$API_URL" npm run build

echo "Uploading to s3://$BUCKET"
aws s3 sync dist/ "s3://$BUCKET/" --delete --region "$REGION"

DOMAIN="${FRONTEND_DOMAIN#https://}"
DIST_ID=$(aws cloudfront list-distributions --region "$REGION" \
  --query "DistributionList.Items[?DomainName=='$DOMAIN'].Id" --output text)

if [[ -n "$DIST_ID" && "$DIST_ID" != "None" ]]; then
  echo "Invalidating CloudFront $DIST_ID"
  aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" >/dev/null
fi

echo "Done. Dashboard: https://$DOMAIN"
