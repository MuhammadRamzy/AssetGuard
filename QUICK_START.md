# Quick Start - Host AssetGuard on AWS

## Fastest Way to Deploy (5 Steps)

### 1. Prerequisites (One-time setup)

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

# Install AWS CDK
npm install -g aws-cdk

# Configure AWS
aws configure
# Enter your AWS Access Key ID, Secret Key, Region (e.g., us-east-1), and json
```

### 2. Install Dependencies

```bash
cd /home/mhdramzy/projects/AWS

# Backend
cd backend && pip3 install -r requirements.txt && cd ..

# Frontend
cd frontend && npm install && cd ..

# Infrastructure
cd infrastructure/cdk && npm install && cd ../..
```

### 3. Bootstrap CDK (First time only)

```bash
cd infrastructure/cdk
cdk bootstrap
cd ../..
```

### 4. Deploy Everything

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Deploy (this does everything)
./scripts/deploy-all.sh
```

**OR** deploy manually:

```bash
# Deploy infrastructure
cd infrastructure/cdk
cdk deploy
# Note the API Gateway URL from outputs

# Configure frontend
cd ../../frontend
echo "NEXT_PUBLIC_API_URL=<API_URL_FROM_ABOVE>" > .env.local

# Build and deploy frontend
npm run build

# Get bucket name and deploy
BUCKET=$(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)
aws s3 sync out/ s3://$BUCKET/ --delete

# Invalidate CloudFront
DIST_ID=$(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionId'].OutputValue" --output text)
aws cloudfront create-invalidation --distribution-id $DIST_ID --paths "/*"
```

### 5. Get Your URLs

```bash
# Frontend URL
aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionUrl'].OutputValue" \
  --output text

# API URL
aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='ApiGatewayUrl'].OutputValue" \
  --output text
```

**Done!** Open the frontend URL in your browser.

## Common Commands

```bash
# View stack status
aws cloudformation describe-stacks --stack-name AssetGuardStack

# View Lambda logs
aws logs tail /aws/lambda/AssetGuardStack-HealthEvaluationLambda-XXXXX --follow

# Test API
curl $(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='ApiGatewayUrl'].OutputValue" --output text)/components

# Update frontend
cd frontend && npm run build && aws s3 sync out/ s3://$(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)/ --delete

# Delete everything
cd infrastructure/cdk && cdk destroy
```

## Need Help?

- See **HOSTING_GUIDE.md** for detailed instructions
- See **DEPLOYMENT.md** for troubleshooting
- Check AWS Console for resource status

