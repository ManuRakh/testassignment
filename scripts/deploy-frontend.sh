#!/usr/bin/env bash
set -euo pipefail

STACK_NAME="${1:-uk-finance-compare}"
REGION="${AWS_REGION:-eu-west-2}"

BUCKET=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" \
  --output text)

DIST_ID=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendUrl'].OutputValue" \
  --output text)

API_URL=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" \
  --output text)

echo "Building frontend with API_URL=$API_URL"
cd "$(dirname "$0")/../frontend"
VITE_API_URL="$API_URL" npm run build

echo "Uploading to s3://$BUCKET"
aws s3 sync dist/ "s3://$BUCKET/" --delete

echo "Invalidating CloudFront cache"
# Extract distribution ID from domain via list (simpler: invalidate by path)
aws cloudfront create-invalidation \
  --distribution-id "$(aws cloudfront list-distributions --query "DistributionList.Items[?DomainName=='${DIST_ID#https://}'].Id" --output text)" \
  --paths "/*" 2>/dev/null || echo "Skip invalidation if distribution lookup fails"

echo "Frontend deployed: $DIST_ID"
