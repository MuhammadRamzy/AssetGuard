#!/bin/bash

# Deploy Frontend to S3 and CloudFront
# This script builds the Next.js app and deploys it to S3

set -e

echo "Deploying AssetGuard Frontend..."

# Get stack outputs
STACK_NAME="AssetGuardStack"
REGION=${AWS_REGION:-us-east-1}

# Build the frontend
cd frontend
echo "Building Next.js application..."
npm install
npm run build

# Get the S3 bucket name from stack outputs
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --region $REGION \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" \
  --output text 2>/dev/null || echo "")

if [ -z "$BUCKET_NAME" ]; then
  # Try alternative output name
  BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name $STACK_NAME \
    --region $REGION \
    --query "Stacks[0].Outputs[?contains(OutputKey,'Frontend')].OutputValue" \
    --output text 2>/dev/null | head -1 || echo "")
fi

if [ -z "$BUCKET_NAME" ]; then
  echo "Error: Could not find frontend bucket. Please deploy infrastructure first."
  exit 1
fi

echo "Deploying to S3 bucket: $BUCKET_NAME"

# Sync files to S3
aws s3 sync out/ s3://$BUCKET_NAME/ --delete --region $REGION

# Invalidate CloudFront cache
DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --region $REGION \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionId'].OutputValue" \
  --output text 2>/dev/null || echo "")

if [ -n "$DISTRIBUTION_ID" ]; then
  echo "Invalidating CloudFront cache..."
  aws cloudfront create-invalidation \
    --distribution-id $DISTRIBUTION_ID \
    --paths "/*" \
    --region $REGION
fi

echo "Frontend deployment completed!"
echo "Frontend URL: https://$BUCKET_NAME.s3-website-$REGION.amazonaws.com"

