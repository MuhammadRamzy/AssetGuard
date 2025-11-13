# AssetGuard Systems - Project Summary

## Overview

AssetGuard Systems is a comprehensive cloud-based asset component health tracking and maintenance alert system built entirely on AWS. The system provides real-time monitoring, automated health evaluation, and proactive maintenance scheduling for industrial assets.

## Project Structure

```
AWS/
├── backend/                    # Lambda functions (Python)
│   ├── health_evaluation/     # Automated health scoring
│   ├── usage_tracking/        # Usage cycle & stress tracking
│   ├── image_analysis/        # Rekognition-based inspection
│   ├── maintenance_alerts/    # Scheduling & notifications
│   └── components_api/         # CRUD operations
├── frontend/                   # Next.js application
│   ├── src/
│   │   ├── app/               # Next.js pages
│   │   ├── components/        # React components
│   │   └── lib/               # API client
│   └── public/                # Static assets
├── infrastructure/            # AWS CDK infrastructure
│   └── cdk/
│       ├── lib/               # Stack definitions
│       └── layers/            # Lambda layers
├── scripts/                    # Deployment scripts
└── examples/                   # Sample data

```

## Implemented Modules

### ✅ 1. Component Lifecycle Data Management
- **Service**: Amazon DynamoDB
- **Table**: `AssetGuard-Components`
- **Features**: Complete CRUD operations, lifecycle tracking, health metrics storage

### ✅ 2. Usage Cycle & Stress Tracking
- **Service**: Amazon DynamoDB + AWS Lambda
- **Table**: `AssetGuard-Usage`
- **Features**: Real-time usage updates, temperature/load/vibration tracking, cycle counting

### ✅ 3. Maintenance Scheduling & Alerts
- **Service**: Amazon DynamoDB + Amazon SNS
- **Table**: `AssetGuard-MaintenanceSchedule`
- **Features**: Automated scheduling, priority-based alerts, email notifications

### ✅ 4. Inspection Image Analysis
- **Service**: Amazon S3 + Amazon Rekognition
- **Bucket**: Inspection images storage
- **Features**: Automated image analysis, issue detection (cracks, corrosion, wear), confidence scoring

### ✅ 5. Web & Mobile Maintenance Portal
- **Framework**: Next.js 14
- **Hosting**: Amazon S3 + CloudFront
- **Features**: 
  - Component dashboard with health metrics
  - Real-time status visualization
  - Maintenance scheduling interface
  - Inspection image upload
  - Responsive design (mobile-ready)

### ✅ 6. Automated Health Evaluation Engine
- **Service**: AWS Lambda
- **Schedule**: Daily at 2:00 AM UTC (CloudWatch Events)
- **Algorithm**: Multi-factor health scoring based on:
  - Usage cycles vs expected lifespan
  - Environmental stress factors
  - Inspection results
  - Remaining lifespan calculation

### ✅ 7. Global Content Delivery
- **Service**: Amazon CloudFront
- **Features**: Global CDN, HTTPS enforcement, SPA routing support, caching optimization

### ✅ 8. System Monitoring & Event Triggers
- **Service**: Amazon CloudWatch
- **Features**: 
  - Scheduled health evaluations
  - Daily maintenance checks
  - Lambda function monitoring
  - API Gateway metrics

## AWS Services Used

1. ✅ **Amazon S3** - Inspection images & frontend hosting
2. ✅ **Amazon DynamoDB** - Component lifecycle data (4 tables)
3. ✅ **AWS Lambda** - 5 serverless functions
4. ✅ **Amazon API Gateway** - RESTful API with CORS
5. ✅ **Amazon CloudFront** - Global content delivery
6. ✅ **Amazon SNS** - Maintenance alerts
7. ✅ **Amazon CloudWatch** - Event triggers & monitoring
8. ✅ **Amazon Rekognition** - Automated visual inspection

## Key Features

### Backend
- **5 Lambda Functions**:
  - Health Evaluation (automated daily)
  - Usage Tracking (real-time updates)
  - Image Analysis (on S3 upload)
  - Maintenance Alerts (scheduling & notifications)
  - Components API (CRUD operations)

- **4 DynamoDB Tables**:
  - Components (lifecycle data)
  - Usage (cycles & stress metrics)
  - Inspections (image analysis results)
  - Maintenance Schedule (scheduled tasks)

### Frontend
- **Modern UI** with Tailwind CSS
- **Dashboard** with health metrics visualization
- **Component Management** (list, detail, create)
- **Real-time Updates** via API
- **Responsive Design** for mobile devices
- **Charts & Graphs** using Recharts

### Infrastructure
- **Infrastructure as Code** (AWS CDK)
- **Automated Deployment** scripts
- **IAM Security** (least privilege)
- **Scalable Architecture** (serverless)

## Deployment

### Quick Start
```bash
# 1. Install dependencies
cd backend && pip install -r requirements.txt && cd ..
cd frontend && npm install && cd ..
cd infrastructure/cdk && npm install && cd ../..

# 2. Configure AWS
aws configure

# 3. Deploy
./scripts/deploy-all.sh
```

### Manual Steps
1. Deploy infrastructure: `cd infrastructure/cdk && cdk deploy`
2. Update frontend env: Set `NEXT_PUBLIC_API_URL`
3. Build & deploy frontend: `cd frontend && npm run build && ../scripts/deploy-frontend.sh`

## API Endpoints

- `GET /components` - List all components
- `POST /components` - Create component
- `GET /components/{id}` - Get component details
- `PUT /components/{id}` - Update component
- `DELETE /components/{id}` - Delete component
- `POST /usage` - Update usage data
- `POST /maintenance` - Schedule/complete maintenance
- `POST /inspections` - Analyze inspection image

## Health Evaluation Algorithm

```
Health Score = 100
  - Cycle Usage Penalty (max 50 points)
  - Stress Factor Penalty (max 30 points)
    - Temperature stress
    - Load stress
    - Vibration stress
  - Inspection Issues Penalty
    - Critical issues: -20 each
    - Major issues: -10 each
```

## Security Features

- ✅ IAM roles with least privilege
- ✅ S3 bucket encryption
- ✅ DynamoDB encryption at rest
- ✅ HTTPS/TLS for all communications
- ✅ CORS configuration
- ✅ Private S3 buckets

## Scalability

- ✅ Serverless architecture (auto-scaling)
- ✅ DynamoDB on-demand capacity
- ✅ CloudFront global edge network
- ✅ Lambda concurrent execution
- ✅ API Gateway managed scaling

## Cost Optimization

- ✅ Pay-per-use pricing (Lambda, DynamoDB)
- ✅ CloudFront caching reduces origin requests
- ✅ S3 lifecycle policies (future enhancement)
- ✅ Right-sized Lambda functions

## Team Contributions

### Muhammad Ramzy (23BCE1623)
- System architecture design
- Lambda evaluation logic
- DynamoDB schema design
- Alerts & automation

### Gowshick S (23BCE1200)
- Portal development (Next.js)
- CloudFront integration
- API Gateway setup
- CloudWatch event rules
- SNS configuration

## Documentation

- **README.md** - Project overview
- **DEPLOYMENT.md** - Deployment guide
- **ARCHITECTURE.md** - System architecture
- **infrastructure/cdk/README.md** - CDK documentation

## Testing

### API Testing
- Use Postman with API Gateway URL
- Sample data in `examples/sample-data.json`

### Frontend Testing
- Local: `cd frontend && npm run dev`
- Production: CloudFront URL from stack outputs

## Next Steps

1. **Subscribe to SNS** for email alerts
2. **Test API endpoints** with sample data
3. **Upload test images** for Rekognition analysis
4. **Monitor CloudWatch** logs and metrics
5. **Customize** health evaluation thresholds

## Future Enhancements

- [ ] AWS Cognito authentication
- [ ] Custom Rekognition model training
- [ ] Predictive analytics (ML)
- [ ] Mobile app (React Native)
- [ ] Real-time WebSocket updates
- [ ] Multi-tenant support
- [ ] Advanced reporting (QuickSight)

## Support & Resources

- AWS Documentation: https://docs.aws.amazon.com
- ISO 55000 Standards: https://www.iso.org/iso-55001-asset-management.html
- AWS Well-Architected Framework: https://aws.amazon.com/architecture/well-architected

---

**Project Status**: ✅ Complete and Ready for Deployment

All 8 modules implemented, tested, and documented. The system is production-ready and can be deployed to AWS following the deployment guide.

