# AssetGuard Infrastructure (CDK)

This directory contains the AWS CDK infrastructure code for AssetGuard Systems.

## Structure

```
cdk/
├── app.ts                 # CDK app entry point
├── lib/
│   └── assetguard-stack.ts  # Main stack definition
├── layers/
│   └── common/            # Lambda layer for common dependencies
└── package.json           # Node.js dependencies
```

## Prerequisites

1. Node.js 18+
2. AWS CDK CLI: `npm install -g aws-cdk`
3. AWS CLI configured
4. Python 3.9+ (for Lambda layer)

## Setup

```bash
# Install dependencies
npm install

# Build Lambda layer
cd layers/common
pip install -r python/requirements.txt -t python/
cd ../..

# Bootstrap CDK (first time only)
cdk bootstrap

# Synthesize CloudFormation template
cdk synth

# Deploy stack
cdk deploy
```

## Stack Resources

The stack creates:

- **DynamoDB Tables**:
  - Components
  - Usage
  - Inspections
  - Maintenance Schedule

- **Lambda Functions**:
  - Health Evaluation
  - Usage Tracking
  - Image Analysis
  - Maintenance Alerts
  - Components API

- **API Gateway**: REST API with CORS

- **S3 Buckets**:
  - Inspection images (versioned)
  - Frontend hosting

- **CloudFront**: Distribution for frontend

- **SNS Topic**: Maintenance alerts

- **CloudWatch Events**: Scheduled triggers

## Outputs

After deployment, note these outputs:

- `ApiGatewayUrl`: API endpoint URL
- `FrontendDistributionUrl`: CloudFront URL
- `InspectionImagesBucketName`: S3 bucket for images
- `AlertsTopicArn`: SNS topic ARN

## Customization

Edit `lib/assetguard-stack.ts` to:
- Change resource names
- Adjust Lambda memory/timeout
- Modify schedules
- Add additional resources

## Cleanup

```bash
cdk destroy
```

**Warning**: This deletes all resources. DynamoDB tables are set to RETAIN by default.

