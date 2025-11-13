# AssetGuard Systems - Asset Component Health Tracking & Maintenance Alerts

A cloud-based system that tracks vital components' usage patterns, maintenance needs, and overall operational health across industrial assets.

## Team Members
- Muhammad Ramzy – 23BCE1623 (System architecture, Lambda evaluation logic, DynamoDB schema, Alerts & automation)
- Gowshick S – 23BCE1200 (Portal development, CloudFront integration, API Gateway setup, CloudWatch event rules, SNS configuration)

## Architecture

### AWS Services Used
1. **Amazon S3** – Store inspection images/reports
2. **Amazon DynamoDB** – Store component lifecycle data
3. **AWS Lambda** – Process health calculations & automation
4. **Amazon API Gateway** – Secure component status updates
5. **Amazon CloudFront** – Global portal delivery
6. **Amazon SNS** – Maintenance alerts
7. **Amazon CloudWatch** – Event triggers & monitoring
8. **Amazon Rekognition** – Automated visual inspection

### Modules
1. Component Lifecycle Data Management
2. Usage Cycle & Stress Tracking
3. Maintenance Scheduling & Alerts
4. Inspection Image Analysis
5. Web & Mobile Maintenance Portal
6. Automated Health Evaluation Engine
7. Global Content Delivery
8. System Monitoring & Event Triggers

## Project Structure

```
AWS/
├── backend/              # Lambda functions
│   ├── health_evaluation/
│   ├── usage_tracking/
│   ├── image_analysis/
│   └── maintenance_alerts/
├── frontend/            # Next.js application
│   ├── src/
│   ├── public/
│   └── ...
├── infrastructure/      # AWS CDK infrastructure
│   └── cdk/
└── scripts/            # Deployment scripts
```

## Prerequisites

- Node.js 18+ and npm
- Python 3.9+
- AWS CLI configured
- AWS CDK CLI installed (`npm install -g aws-cdk`)
- AWS Account with appropriate permissions

## 🚀 Quick Start - Host on AWS

**Fastest way to deploy:**

```bash
# 1. Install prerequisites (one-time)
npm install -g aws-cdk
aws configure  # Enter your AWS credentials

# 2. Install dependencies
cd backend && pip3 install -r requirements.txt && cd ..
cd frontend && npm install && cd ..
cd infrastructure/cdk && npm install && cd ../..

# 3. Bootstrap CDK (first time only)
cd infrastructure/cdk && cdk bootstrap && cd ../..

# 4. Deploy everything
chmod +x scripts/*.sh
./scripts/deploy-all.sh
```

**For detailed step-by-step instructions, see:**
- 📖 **[HOSTING_GUIDE.md](HOSTING_GUIDE.md)** - Complete hosting guide
- ⚡ **[QUICK_START.md](QUICK_START.md)** - Quick reference

## Setup Instructions (Detailed)

1. **Install dependencies:**
   ```bash
   # Backend
   cd backend
   pip install -r requirements.txt

   # Frontend
   cd frontend
   npm install

   # Infrastructure
   cd infrastructure/cdk
   npm install
   ```

2. **Configure AWS:**
   ```bash
   aws configure
   ```

3. **Deploy Infrastructure:**
   ```bash
   cd infrastructure/cdk
   cdk bootstrap
   cdk deploy
   ```

4. **Deploy Backend:**
   ```bash
   ./scripts/deploy-backend.sh
   ```

5. **Deploy Frontend:**
   ```bash
   cd frontend
   npm run build
   ./scripts/deploy-frontend.sh
   ```

## Environment Variables

Create `.env` files as needed:
- `frontend/.env.local` - API Gateway endpoint
- `backend/.env` - AWS resource ARNs

## Testing

- API Testing: Use Postman with the provided collection
- Frontend: `cd frontend && npm run dev`
- Backend: Unit tests in each Lambda function directory

## References

- [AWS Documentation](https://docs.aws.amazon.com)
- [ISO 55000 Asset Management Standards](https://www.iso.org/iso-55001-asset-management.html)
- [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected)

