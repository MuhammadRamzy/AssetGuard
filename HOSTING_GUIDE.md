# AssetGuard Systems - AWS Hosting Guide

This guide will walk you through hosting the AssetGuard Systems application on AWS step by step.

## Prerequisites Checklist

Before starting, ensure you have:

- [ ] AWS Account with admin/appropriate permissions
- [ ] AWS CLI installed (`aws --version`)
- [ ] AWS CLI configured (`aws configure`)
- [ ] Node.js 18+ installed (`node --version`)
- [ ] Python 3.9+ installed (`python3 --version`)
- [ ] npm installed (`npm --version`)
- [ ] AWS CDK CLI installed (`npm install -g aws-cdk`)

## Step-by-Step Hosting Instructions

### Step 1: Install Prerequisites

#### Install AWS CLI (if not installed)
```bash
# On Linux/Mac
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Verify installation
aws --version
```

#### Install AWS CDK (if not installed)
```bash
npm install -g aws-cdk
cdk --version
```

### Step 2: Configure AWS Credentials

```bash
aws configure
```

You'll be prompted for:
- **AWS Access Key ID**: Get from AWS Console → IAM → Users → Security Credentials
- **AWS Secret Access Key**: Get from same location
- **Default region**: e.g., `us-east-1`, `us-west-2`, `eu-west-1`
- **Default output format**: `json`

**Important**: Ensure your AWS user has permissions for:
- CloudFormation
- Lambda
- DynamoDB
- S3
- API Gateway
- CloudFront
- SNS
- CloudWatch
- IAM (for creating roles)

### Step 3: Install Project Dependencies

```bash
# Navigate to project root
cd /home/mhdramzy/projects/AWS

# Install backend dependencies
cd backend
pip3 install -r requirements.txt
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install infrastructure dependencies
cd infrastructure/cdk
npm install
cd ../..
```

### Step 4: Bootstrap AWS CDK (First Time Only)

CDK needs to bootstrap your AWS account to create necessary resources:

```bash
cd infrastructure/cdk

# Bootstrap CDK (replace us-east-1 with your region)
cdk bootstrap aws://ACCOUNT-ID/us-east-1

# Or let CDK detect your account
cdk bootstrap

cd ../..
```

**Note**: Replace `ACCOUNT-ID` with your AWS account ID (found in AWS Console top-right).

### Step 5: Deploy Infrastructure

This creates all AWS resources (Lambda, DynamoDB, S3, API Gateway, etc.):

```bash
cd infrastructure/cdk

# Review what will be created (optional)
cdk synth

# Deploy the stack
cdk deploy

# You'll be prompted to approve IAM changes - type 'y' and press Enter
```

**Wait for deployment** (takes 5-10 minutes). You'll see outputs like:
- `ApiGatewayUrl`: Your API endpoint
- `FrontendDistributionUrl`: Your frontend URL
- `InspectionImagesBucketName`: S3 bucket name
- `AlertsTopicArn`: SNS topic ARN

**Save these outputs** - you'll need them!

### Step 6: Configure Frontend Environment

After deployment, get the API Gateway URL and configure the frontend:

```bash
# Get API Gateway URL from stack outputs
cd infrastructure/cdk
API_URL=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='ApiGatewayUrl'].OutputValue" \
  --output text)

echo "API URL: $API_URL"

# Create frontend environment file
cd ../../frontend
echo "NEXT_PUBLIC_API_URL=$API_URL" > .env.local

# Verify
cat .env.local

cd ..
```

### Step 7: Build and Deploy Frontend

```bash
cd frontend

# Build the Next.js application
npm run build

# This creates an 'out' directory with static files
```

Now deploy to S3:

```bash
# Get the S3 bucket name
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" \
  --output text)

echo "Deploying to bucket: $BUCKET_NAME"

# Upload files to S3
aws s3 sync out/ s3://$BUCKET_NAME/ --delete

# Get CloudFront distribution ID
DIST_ID=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionId'].OutputValue" \
  --output text)

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id $DIST_ID \
  --paths "/*"

cd ..
```

### Step 8: Access Your Application

Get your frontend URL:

```bash
aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionUrl'].OutputValue" \
  --output text
```

**Open this URL in your browser** - your application is now live!

### Step 9: Subscribe to Maintenance Alerts (Optional)

Set up email notifications for maintenance alerts:

```bash
# Get SNS topic ARN
TOPIC_ARN=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='AlertsTopicArn'].OutputValue" \
  --output text)

# Subscribe your email
aws sns subscribe \
  --topic-arn $TOPIC_ARN \
  --protocol email \
  --notification-endpoint your-email@example.com
```

**Check your email** and confirm the subscription.

## Quick Deployment Script

For faster deployment, use the provided script:

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Deploy everything
./scripts/deploy-all.sh
```

This script automates steps 4-7.

## Verification Steps

### 1. Test API Endpoint

```bash
# Get API URL
API_URL=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='ApiGatewayUrl'].OutputValue" \
  --output text)

# Test API
curl $API_URL/components
```

Should return: `{"components":[]}` (empty initially)

### 2. Test Frontend

Open the CloudFront URL in your browser. You should see the AssetGuard dashboard.

### 3. Create a Test Component

Use the frontend UI or API:

```bash
curl -X POST $API_URL/components \
  -H "Content-Type: application/json" \
  -d '{
    "componentName": "Test Component",
    "assetId": "ASSET-001",
    "componentType": "Bearing",
    "expectedLifespanCycles": 10000,
    "expectedLifespanDays": 365
  }'
```

### 4. Check CloudWatch Logs

```bash
# List Lambda functions
aws lambda list-functions --query "Functions[?contains(FunctionName, 'AssetGuard')].FunctionName"

# View logs for a function
aws logs tail /aws/lambda/AssetGuardStack-HealthEvaluationLambda-XXXXX --follow
```

## Troubleshooting

### Issue: CDK Bootstrap Fails

**Error**: "Could not assume role"

**Solution**: Ensure your AWS credentials have proper permissions:
```bash
aws sts get-caller-identity
```

### Issue: Deployment Fails - Bucket Name Already Exists

**Error**: "Bucket name already exists"

**Solution**: S3 bucket names are globally unique. Edit `infrastructure/cdk/lib/assetguard-stack.ts` and change bucket names:
```typescript
bucketName: `assetguard-inspection-images-${this.account}-${this.region}-unique-id`
```

### Issue: Frontend Shows API Errors

**Error**: CORS or 403 errors

**Solution**: 
1. Verify `.env.local` has correct API URL
2. Check API Gateway CORS settings (should be configured in CDK)
3. Rebuild frontend: `cd frontend && npm run build`

### Issue: Lambda Function Errors

**Error**: "Module not found" or import errors

**Solution**: Lambda layer might not be created. Check:
```bash
aws lambda list-layers
```

If missing, the CDK deployment should create it. Redeploy if needed.

### Issue: CloudFront Shows Old Content

**Solution**: Invalidate cache:
```bash
DIST_ID=$(aws cloudformation describe-stacks \
  --stack-name AssetGuardStack \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionId'].OutputValue" \
  --output text)

aws cloudfront create-invalidation --distribution-id $DIST_ID --paths "/*"
```

## Cost Estimation

Approximate monthly costs (varies by usage):

- **DynamoDB**: $0.25 per million requests (on-demand)
- **Lambda**: $0.20 per million requests + compute time
- **API Gateway**: $3.50 per million requests
- **S3**: $0.023 per GB storage + requests
- **CloudFront**: $0.085 per GB data transfer
- **SNS**: $0.50 per million requests
- **CloudWatch**: Free tier includes 10 custom metrics

**Estimated**: $10-50/month for light usage, $50-200/month for moderate usage.

## Security Best Practices

1. **Enable MFA** on your AWS account
2. **Use IAM roles** instead of access keys when possible
3. **Enable CloudTrail** for audit logging
4. **Set up billing alerts** in AWS Console
5. **Review IAM policies** regularly
6. **Enable S3 bucket versioning** (already configured)
7. **Use HTTPS only** (CloudFront enforces this)

## Monitoring Your Application

### View CloudWatch Metrics

```bash
# Open CloudWatch Console
aws cloudwatch list-metrics --namespace AWS/Lambda
```

### Set Up Alarms

```bash
# Example: Alert on Lambda errors
aws cloudwatch put-metric-alarm \
  --alarm-name AssetGuard-LambdaErrors \
  --alarm-description "Alert on Lambda function errors" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold
```

## Updating Your Application

### Update Backend (Lambda Functions)

```bash
cd infrastructure/cdk
cdk deploy
```

### Update Frontend

```bash
cd frontend
npm run build
aws s3 sync out/ s3://$BUCKET_NAME/ --delete
aws cloudfront create-invalidation --distribution-id $DIST_ID --paths "/*"
```

## Cleanup (Remove All Resources)

**Warning**: This deletes everything including data!

```bash
cd infrastructure/cdk
cdk destroy
```

Type `y` to confirm. This will:
- Delete Lambda functions
- Delete API Gateway
- Delete CloudFront distribution
- Delete S3 buckets (if not set to retain)
- **Keep DynamoDB tables** (set to RETAIN by default)

To delete DynamoDB tables manually:
```bash
aws dynamodb delete-table --table-name AssetGuard-Components
aws dynamodb delete-table --table-name AssetGuard-Usage
aws dynamodb delete-table --table-name AssetGuard-Inspections
aws dynamodb delete-table --table-name AssetGuard-MaintenanceSchedule
```

## Next Steps

1. ✅ **Test the application** with sample data
2. ✅ **Subscribe to SNS** for alerts
3. ✅ **Set up monitoring** and alarms
4. ✅ **Configure custom domain** (optional)
5. ✅ **Add authentication** (Cognito - future enhancement)

## Support

- Check **DEPLOYMENT.md** for detailed deployment info
- Check **ARCHITECTURE.md** for system architecture
- AWS Documentation: https://docs.aws.amazon.com
- CDK Documentation: https://docs.aws.amazon.com/cdk

---

**Your application is now hosted on AWS!** 🚀

