# AssetGuard Systems - Deployment Guide

This guide will walk you through deploying the complete AssetGuard Systems application to AWS.

## Prerequisites

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured (`aws configure`)
3. **Node.js** 18+ and npm
4. **Python** 3.9+ (for Lambda functions)
5. **AWS CDK CLI** (/`)

## Quick Start

### 1. Install Dependencies

```bash
# Backend dependencies
cd backend
pip install -r requirements.txt
cd ..

# Frontend dependencies
cd frontend
npm install
cd ..

# Infrastructure dependencies
cd infrastructure/cdk
npm install
cd ../..
```

### 2. Configure AWS

```bash
aws configure
# Enter your AWS Access Key ID
# Enter your AWS Secret Access Key
# Enter your default region (e.g., us-east-1)
# Enter output format (json)
```

### 3. Bootstrap CDK (First Time Only)

```bash
cd infrastructure/cdk
cdk bootstrap
cd ../..
```

### 4. Deploy Everything

```bash
# Make scripts executable (if not already)
chmod +x scripts/*.sh

# Deploy all components
./scripts/deploy-all.sh
```

Or deploy step by step:

```bash
# Step 1: Deploy Infrastructure
cd infrastructure/cdk
cdk deploy

# Step 2: Note the API Gateway URL from outputs
# Step 3: Update frontend/.env.local with API URL
echo "NEXT_PUBLIC_API_URL=<your-api-gateway-url>" > ../frontend/.env.local

# Step 4: Deploy Frontend
cd ../../frontend
npm run build
cd ../scripts
./deploy-frontend.sh
```

## Manual Deployment Steps

### Infrastructure (CDK)

1. Navigate to infrastructure directory:
   ```bash
   cd infrastructure/cdk
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Synthesize CloudFormation template:
   ```bash
   cdk synth
   ```

4. Deploy stack:
   ```bash
   cdk deploy
   ```

5. Note the outputs:
   - API Gateway URL
   - CloudFront Distribution URL
   - S3 Bucket Names
   - SNS Topic ARN

### Backend (Lambda Functions)

Lambda functions are automatically deployed via CDK. If you need to update them manually:

1. Package a Lambda function:
   ```bash
   cd backend/health_evaluation
   zip -r function.zip lambda_function.py
   ```

2. Update function:
   ```bash
   aws lambda update-function-code \
     --function-name AssetGuardStack-HealthEvaluationLambda-XXXXX \
     --zip-file fileb://function.zip
   ```

### Frontend (Next.js + S3 + CloudFront)

1. Build the application:
   ```bash
   cd frontend
   npm install
   npm run build
   ```

2. Get S3 bucket name:
   ```bash
   aws cloudformation describe-stacks \
     --stack-name AssetGuardStack \
     --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" \
     --output text
   ```

3. Deploy to S3:
   ```bash
   aws s3 sync out/ s3://<bucket-name>/ --delete
   ```

4. Invalidate CloudFront cache:
   ```bash
   # Get distribution ID
   DIST_ID=$(aws cloudformation describe-stacks \
     --stack-name AssetGuardStack \
     --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionId'].OutputValue" \
     --output text)

   # Create invalidation
   aws cloudfront create-invalidation \
     --distribution-id $DIST_ID \
     --paths "/*"
   ```

## Configuration

### Environment Variables

**Frontend** (`frontend/.env.local`):
```
NEXT_PUBLIC_API_URL=https://your-api-gateway-url.execute-api.region.amazonaws.com/prod
```

**Backend** (set via CDK in `infrastructure/cdk/lib/assetguard-stack.ts`):
- `COMPONENTS_TABLE`: DynamoDB table name
- `USAGE_TABLE`: DynamoDB table name
- `INSPECTIONS_TABLE`: DynamoDB table name
- `MAINTENANCE_SCHEDULE_TABLE`: DynamoDB table name
- `ALERTS_TOPIC_ARN`: SNS topic ARN
- `INSPECTION_IMAGES_BUCKET`: S3 bucket name

### SNS Subscription

Subscribe to maintenance alerts:

```bash
# Get topic ARN
TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='AlertsTopicArn'].OutputValue" \
  --output text)

# Subscribe via email
aws sns subscribe \
  --topic-arn $TOPIC_ARN \
  --protocol email \
  --notification-endpoint your-email@example.com
```

## Testing

### API Testing with Postman

1. Import the API Gateway URL
2. Test endpoints:
   - `GET /components` - List all components
   - `POST /components` - Create component
   - `GET /components/{id}` - Get component details
   - `POST /usage` - Update usage data
   - `POST /maintenance` - Schedule maintenance
   - `POST /inspections` - Analyze inspection image

### Frontend Testing

1. Access the CloudFront URL from stack outputs
2. Or test locally:
   ```bash
   cd frontend
   npm run dev
   # Open http://localhost:3000
   ```

## Monitoring

### CloudWatch Logs

View Lambda function logs:
```bash
aws logs tail /aws/lambda/AssetGuardStack-HealthEvaluationLambda-XXXXX --follow
```

### CloudWatch Metrics

Monitor:
- Lambda invocations and errors
- API Gateway requests and latency
- DynamoDB read/write capacity
- S3 bucket size

### CloudWatch Alarms

Set up alarms for:
- Lambda errors
- API Gateway 5xx errors
- High DynamoDB throttling

## Troubleshooting

### CDK Deployment Issues

1. **Bootstrap error**: Run `cdk bootstrap` in your region
2. **Permission errors**: Check IAM permissions
3. **Bucket name conflicts**: Change bucket names in stack

### Lambda Function Issues

1. Check CloudWatch Logs for errors
2. Verify environment variables are set
3. Test locally with sample events

### Frontend Issues

1. Check browser console for API errors
2. Verify `NEXT_PUBLIC_API_URL` is set correctly
3. Check CORS settings in API Gateway

### API Gateway Issues

1. Check API Gateway logs
2. Verify Lambda integration
3. Test with Postman/curl

## Cost Optimization

1. **DynamoDB**: Using on-demand billing (pay per request)
2. **Lambda**: Configured with appropriate memory/timeout
3. **S3**: Lifecycle policies for old inspection images
4. **CloudFront**: Caching reduces origin requests

## Security Best Practices

1. **IAM Roles**: Least privilege principle
2. **S3 Buckets**: Private by default, CORS configured
3. **API Gateway**: CORS enabled for frontend
4. **Secrets**: Use AWS Secrets Manager for sensitive data
5. **VPC**: Consider VPC for Lambda if needed

## Cleanup

To remove all resources:

```bash
cd infrastructure/cdk
cdk destroy
```

**Warning**: This will delete all resources including DynamoDB tables and S3 buckets (unless configured to retain).

## Support

For issues or questions:
- Check AWS CloudWatch Logs
- Review CDK stack outputs
- Consult AWS documentation
- Check project README.md

## Next Steps

1. Set up SNS email subscriptions for alerts
2. Configure custom domain for CloudFront
3. Set up CI/CD pipeline
4. Add authentication/authorization
5. Implement custom Rekognition model for better image analysis

