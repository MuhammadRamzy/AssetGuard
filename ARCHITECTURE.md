# AssetGuard Systems - Architecture Documentation

## System Overview

AssetGuard Systems is a cloud-based asset component health tracking and maintenance alert system built on AWS. It provides real-time monitoring, automated health evaluation, and proactive maintenance scheduling.

## Architecture Diagram

```
┌─────────────┐
│   IoT       │
│  Devices    │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  API Gateway    │
└──────┬──────────┘
       │
       ├──────────────┬──────────────┬──────────────┐
       ▼              ▼              ▼              ▼
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│  Usage   │  │Component │  │Maintenance│ │Inspection│
│ Tracking │  │   API    │  │  Alerts   │ │ Analysis │
│ Lambda   │  │  Lambda  │  │  Lambda   │ │  Lambda  │
└────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
     │            │              │              │
     └────────────┴──────────────┴──────────────┘
                   │
        ┌──────────┼──────────┐
        ▼          ▼          ▼
   ┌─────────┐ ┌─────────┐ ┌─────────┐
   │Components│ │  Usage  │ │Inspections│
   │  Table   │ │  Table  │ │  Table   │
   └─────────┘ └─────────┘ └─────────┘
        │
        ▼
   ┌─────────┐
   │Maintenance│
   │ Schedule │
   │  Table   │
   └─────────┘

┌─────────────┐
│  CloudWatch │
│   Events    │
└──────┬──────┘
       │
       ├──────────────┐
       ▼              ▼
┌──────────┐  ┌──────────┐
│  Health  │  │Maintenance│
│Evaluation│  │   Check   │
│  Lambda  │  │  Lambda   │
└────┬─────┘  └────┬──────┘
     │            │
     └─────┬──────┘
           ▼
      ┌────────┐
      │   SNS   │
      │  Topic  │
      └────────┘

┌─────────────┐
│   S3 Bucket │
│  (Images)   │
└──────┬──────┘
       │
       ▼
┌──────────┐
│Rekognition│
└────┬─────┘
     │
     ▼
┌──────────┐
│Inspection│
│ Analysis │
│  Lambda  │
└──────────┘

┌─────────────┐
│  CloudFront │
│ Distribution│
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  S3 Bucket   │
│  (Frontend)  │
└─────────────┘
```

## Component Details

### 1. Component Lifecycle Data Management

**Service**: Amazon DynamoDB  
**Table**: `AssetGuard-Components`

**Schema**:
- `componentId` (Partition Key): String
- `componentName`: String
- `assetId`: String
- `componentType`: String
- `installationDate`: String (ISO 8601)
- `expectedLifespanCycles`: Number
- `expectedLifespanDays`: Number
- `status`: String (active/inactive)
- `healthScore`: Number (0-100)
- `remainingCycles`: Number
- `remainingDays`: Number
- `lastEvaluated`: String (ISO 8601)

**Access**: Components API Lambda

### 2. Usage Cycle & Stress Tracking

**Service**: Amazon DynamoDB  
**Table**: `AssetGuard-Usage`

**Schema**:
- `componentId` (Partition Key): String
- `timestamp` (Sort Key): String (ISO 8601)
- `totalCycles`: Number
- `daysInService`: Number
- `averageCyclesPerDay`: Number
- `averageTemperature`: Number
- `averageLoad`: Number
- `averageVibration`: Number
- `temperatureReadings`: Array
- `loadReadings`: Array
- `vibrationReadings`: Array

**Access**: Usage Tracking Lambda

### 3. Maintenance Scheduling & Alerts

**Service**: Amazon DynamoDB + Amazon SNS  
**Table**: `AssetGuard-MaintenanceSchedule`

**Schema**:
- `scheduleId` (Partition Key): String
- `componentId`: String
- `maintenanceType`: String
- `scheduledDate`: String (ISO 8601)
- `priority`: String (low/medium/high)
- `status`: String (scheduled/completed)
- `notes`: String
- `createdAt`: String (ISO 8601)
- `updatedAt`: String (ISO 8601)

**Alerts**: SNS Topic `AssetGuard-MaintenanceAlerts`

**Access**: Maintenance Alerts Lambda

### 4. Inspection Image Analysis

**Service**: Amazon S3 + Amazon Rekognition  
**Bucket**: `assetguard-inspection-images-{account}-{region}`

**Flow**:
1. Image uploaded to S3 `inspections/{componentId}/{timestamp}.jpg`
2. S3 event triggers Image Analysis Lambda
3. Lambda calls Rekognition API
4. Results stored in Inspections Table

**Rekognition Features**:
- Label Detection
- Text Detection
- Custom Labels (if model trained)

**Table**: `AssetGuard-Inspections`

**Schema**:
- `componentId` (Partition Key): String
- `inspectionId` (Sort Key): String
- `timestamp`: String (ISO 8601)
- `imageS3Bucket`: String
- `imageS3Key`: String
- `imageUrl`: String
- `analysisResult`: Map
- `issuesDetected`: Array
- `status`: String

### 5. Web & Mobile Maintenance Portal

**Frontend**: Next.js 14 (React)
**Hosting**: Amazon S3 + CloudFront

**Features**:
- Component dashboard
- Health metrics visualization
- Maintenance scheduling
- Inspection image upload
- Real-time status updates

**Deployment**:
- Built as static site (`next export`)
- Served via CloudFront CDN
- Cached globally for performance

### 6. Automated Health Evaluation Engine

**Service**: AWS Lambda  
**Function**: `HealthEvaluationLambda`

**Schedule**: Daily at 2:00 AM UTC (CloudWatch Events)

**Algorithm**:
1. Retrieve all active components
2. Get latest usage data
3. Get latest inspection results
4. Calculate health score:
   - Base: 100
   - Cycle usage penalty: up to 50 points
   - Stress factor penalty: up to 30 points
   - Inspection issues penalty: variable
5. Calculate remaining lifespan
6. Check maintenance thresholds
7. Send alerts if needed
8. Update component records

**Health Score Formula**:
```
healthScore = 100
  - min(cycle_usage_percent, 50)
  - min(temp_stress + load_stress + vib_stress, 30)
  - (critical_issues * 20) - (major_issues * 10)
```

### 7. Global Content Delivery

**Service**: Amazon CloudFront

**Configuration**:
- Origin: S3 bucket (frontend)
- Caching: Optimized for static content
- HTTPS: Enforced
- Error Pages: SPA routing support

**Benefits**:
- Low latency worldwide
- Reduced origin load
- DDoS protection
- SSL/TLS termination

### 8. System Monitoring & Event Triggers

**Service**: Amazon CloudWatch

**Event Rules**:
1. **Health Evaluation Rule**
   - Schedule: Daily 2:00 AM UTC
   - Target: HealthEvaluationLambda
   - Purpose: Evaluate all components

2. **Maintenance Check Rule**
   - Schedule: Daily 8:00 AM UTC
   - Target: MaintenanceAlertsLambda
   - Purpose: Check upcoming maintenance

**Monitoring**:
- Lambda function metrics
- API Gateway metrics
- DynamoDB metrics
- S3 metrics
- CloudFront metrics

## Data Flow

### Usage Data Update Flow

1. IoT device or manual entry → API Gateway
2. API Gateway → Usage Tracking Lambda
3. Lambda validates and updates DynamoDB
4. Response returned to client

### Health Evaluation Flow

1. CloudWatch Event triggers Health Evaluation Lambda
2. Lambda queries all components
3. For each component:
   - Fetch usage data
   - Fetch latest inspection
   - Calculate health metrics
   - Update component record
   - Send alerts if needed
4. Results logged to CloudWatch

### Image Analysis Flow

1. User uploads image via frontend
2. Frontend uploads to S3 (with pre-signed URL)
3. S3 event triggers Image Analysis Lambda
4. Lambda calls Rekognition API
5. Results stored in Inspections table
6. Component health updated (if issues found)

### Maintenance Alert Flow

1. Health Evaluation detects threshold breach
2. Lambda publishes to SNS topic
3. SNS sends notification to subscribers
4. Maintenance schedule created in DynamoDB
5. Daily check identifies upcoming maintenance
6. Additional alerts sent 7 days before

## Security

### IAM Roles & Policies

- **Lambda Execution Roles**: Least privilege access
- **API Gateway**: Public read, authenticated write (if auth added)
- **S3 Buckets**: Private with specific access policies
- **DynamoDB**: IAM-based access control

### Data Protection

- **Encryption at Rest**: S3, DynamoDB
- **Encryption in Transit**: HTTPS/TLS
- **CORS**: Configured for frontend domain
- **Access Logging**: Enabled on S3 and API Gateway

## Scalability

### Horizontal Scaling

- **Lambda**: Auto-scales to demand
- **DynamoDB**: On-demand capacity
- **API Gateway**: Managed scaling
- **CloudFront**: Global edge network

### Performance Optimization

- **CloudFront Caching**: Reduces origin requests
- **DynamoDB Indexes**: Fast queries
- **Lambda Layers**: Shared dependencies
- **API Gateway Caching**: Optional response caching

## Cost Optimization

### Resource Sizing

- Lambda memory optimized for workload
- DynamoDB on-demand billing
- S3 lifecycle policies for old images
- CloudFront caching reduces data transfer

### Monitoring Costs

- CloudWatch alarms for cost anomalies
- Regular review of resource usage
- Right-sizing based on metrics

## Disaster Recovery

### Backup Strategy

- **DynamoDB**: Point-in-time recovery (if enabled)
- **S3**: Versioning enabled
- **Lambda**: Code in version control
- **Infrastructure**: CDK as code

### High Availability

- **Multi-AZ**: DynamoDB, S3
- **Regional Redundancy**: CloudFront
- **Lambda**: Regional service

## Future Enhancements

1. **Authentication**: Cognito integration
2. **Custom Rekognition Model**: Trained on component images
3. **Predictive Analytics**: ML-based lifespan prediction
4. **Mobile App**: React Native with same API
5. **Real-time Updates**: WebSocket/API Gateway WebSocket
6. **Multi-tenant**: Organization-based data isolation
7. **Advanced Reporting**: QuickSight integration

