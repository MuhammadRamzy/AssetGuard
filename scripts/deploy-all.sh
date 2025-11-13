#!/bin/bash

# Complete deployment script for AssetGuard Systems
# This script deploys infrastructure, backend, and frontend

set -e

echo "=========================================="
echo "AssetGuard Systems - Complete Deployment"
echo "=========================================="
echo ""

# Check prerequisites
command -v aws >/dev/null 2>&1 || { echo "AWS CLI is required but not installed. Aborting." >&2; exit 1; }
command -v cdk >/dev/null 2>&1 || { echo "AWS CDK is required but not installed. Aborting." >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm is required but not installed. Aborting." >&2; exit 1; }

REGION=${AWS_REGION:-us-east-1}
echo "Region: $REGION"
echo ""

# Step 1: Deploy Infrastructure
echo "Step 1: Deploying AWS Infrastructure..."
cd infrastructure/cdk
npm install
cdk bootstrap --region $REGION
cdk deploy --require-approval never
cd ../..
echo "Infrastructure deployed!"
echo ""

# Step 2: Get API Gateway URL
echo "Step 2: Getting API Gateway URL..."
API_URL=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --region $REGION \
  --query "Stacks[0].Outputs[?OutputKey=='ApiGatewayUrl'].OutputValue" \
  --output text)

if [ -z "$API_URL" ]; then
  echo "Warning: Could not get API Gateway URL. Please set NEXT_PUBLIC_API_URL manually."
else
  echo "API Gateway URL: $API_URL"
  # Update frontend .env.local
  echo "NEXT_PUBLIC_API_URL=$API_URL" > frontend/.env.local
  echo "Updated frontend/.env.local with API URL"
fi
echo ""

# Step 3: Deploy Frontend
echo "Step 3: Deploying Frontend..."
./scripts/deploy-frontend.sh
echo ""

echo "=========================================="
echo "Deployment Complete!"
echo "=========================================="
echo ""
echo "Next Steps:"
echo "1. Subscribe to SNS topic for maintenance alerts"
echo "2. Configure S3 bucket CORS if needed"
echo "3. Test the API endpoints"
echo "4. Access the frontend via CloudFront URL"

