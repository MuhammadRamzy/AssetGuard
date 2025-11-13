# AWS Hosting Checklist

Use this checklist to ensure you complete all steps for hosting AssetGuard on AWS.

## Pre-Deployment

- [ ] AWS Account created and active
- [ ] AWS CLI installed (`aws --version`)
- [ ] AWS CLI configured (`aws configure`)
  - [ ] Access Key ID entered
  - [ ] Secret Access Key entered
  - [ ] Default region selected (e.g., us-east-1)
  - [ ] Output format set to json
- [ ] Node.js 18+ installed (`node --version`)
- [ ] Python 3.9+ installed (`python3 --version`)
- [ ] npm installed (`npm --version`)
- [ ] AWS CDK CLI installed (`npm install -g aws-cdk`)
- [ ] CDK verified (`cdk --version`)

## Installation

- [ ] Backend dependencies installed
  ```bash
  cd backend && pip3 install -r requirements.txt && cd ..
  ```
- [ ] Frontend dependencies installed
  ```bash
  cd frontend && npm install && cd ..
  ```
- [ ] Infrastructure dependencies installed
  ```bash
  cd infrastructure/cdk && npm install && cd ../..
  ```

## Deployment

- [ ] CDK bootstrapped (first time only)
  ```bash
  cd infrastructure/cdk && cdk bootstrap && cd ../..
  ```
- [ ] Infrastructure deployed
  ```bash
  cd infrastructure/cdk && cdk deploy && cd ../..
  ```
- [ ] API Gateway URL saved from stack outputs
- [ ] Frontend environment configured
  ```bash
  cd frontend
  echo "NEXT_PUBLIC_API_URL=<API_URL>" > .env.local
  ```
- [ ] Frontend built
  ```bash
  npm run build
  ```
- [ ] Frontend deployed to S3
  ```bash
  # Get bucket name and deploy
  BUCKET=$(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)
  aws s3 sync out/ s3://$BUCKET/ --delete
  ```
- [ ] CloudFront cache invalidated
  ```bash
  DIST_ID=$(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='FrontendDistributionId'].OutputValue" --output text)
  aws cloudfront create-invalidation --distribution-id $DIST_ID --paths "/*"
  ```

## Verification

- [ ] Frontend URL accessible in browser
- [ ] API endpoint responding
  ```bash
  curl <API_URL>/components
  ```
- [ ] Can create component via frontend
- [ ] Can view component details
- [ ] CloudWatch logs accessible
- [ ] SNS topic created (check AWS Console)

## Post-Deployment

- [ ] SNS email subscription configured (optional)
  ```bash
  TOPIC_ARN=$(aws cloudformation describe-stacks --stack-name AssetGuardStack --query "Stacks[0].Outputs[?OutputKey=='AlertsTopicArn'].OutputValue" --output text)
  aws sns subscribe --topic-arn $TOPIC_ARN --protocol email --notification-endpoint your-email@example.com
  ```
- [ ] Email subscription confirmed (check inbox)
- [ ] Test data created (use examples/sample-data.json)
- [ ] Monitoring set up (optional CloudWatch alarms)

## Important URLs Saved

- [ ] Frontend URL: `https://<distribution-id>.cloudfront.net`
- [ ] API Gateway URL: `https://<api-id>.execute-api.<region>.amazonaws.com/prod`
- [ ] SNS Topic ARN: `arn:aws:sns:<region>:<account>:AssetGuard-MaintenanceAlerts`
- [ ] S3 Bucket Names:
  - [ ] Frontend: `assetguard-frontend-<account>-<region>`
  - [ ] Images: `assetguard-inspection-images-<account>-<region>`

## Troubleshooting

If something fails:

- [ ] Check AWS Console for resource status
- [ ] Review CloudWatch Logs for Lambda errors
- [ ] Verify IAM permissions
- [ ] Check stack outputs in CloudFormation
- [ ] Review HOSTING_GUIDE.md troubleshooting section

## Notes

- Deployment takes approximately 10-15 minutes
- First deployment is slower (creates all resources)
- Subsequent updates are faster (only changed resources)
- DynamoDB tables are set to RETAIN (won't be deleted on stack destroy)

---

**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

