import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3notifications from 'aws-cdk-lib/aws-s3-notifications';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import { Construct } from 'constructs';
import * as path from 'path';

export class AssetGuardStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // S3 Bucket for inspection images
    const inspectionImagesBucket = new s3.Bucket(this, 'InspectionImagesBucket', {
      bucketName: `assetguard-inspection-images-${this.account}-${this.region}`,
      versioned: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      cors: [
        {
          allowedOrigins: ['*'],
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
          allowedHeaders: ['*'],
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // S3 Bucket for frontend hosting
    const frontendBucket = new s3.Bucket(this, 'FrontendBucket', {
      bucketName: `assetguard-frontend-${this.account}-${this.region}`,
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'error.html',
      publicReadAccess: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // CloudFront Distribution for frontend
    const frontendDistribution = new cloudfront.Distribution(this, 'FrontendDistribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(frontendBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cdk.aws_cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachedMethods: cdk.aws_cloudfront.CachedMethods.CACHE_GET_HEAD,
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
        },
      ],
    });

    // DynamoDB Tables
    const componentsTable = new dynamodb.Table(this, 'ComponentsTable', {
      tableName: 'AssetGuard-Components',
      partitionKey: { name: 'componentId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const usageTable = new dynamodb.Table(this, 'UsageTable', {
      tableName: 'AssetGuard-Usage',
      partitionKey: { name: 'componentId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const inspectionsTable = new dynamodb.Table(this, 'InspectionsTable', {
      tableName: 'AssetGuard-Inspections',
      partitionKey: { name: 'componentId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'inspectionId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const maintenanceScheduleTable = new dynamodb.Table(this, 'MaintenanceScheduleTable', {
      tableName: 'AssetGuard-MaintenanceSchedule',
      partitionKey: { name: 'scheduleId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // SNS Topic for alerts
    const alertsTopic = new sns.Topic(this, 'AlertsTopic', {
      topicName: 'AssetGuard-MaintenanceAlerts',
      displayName: 'AssetGuard Maintenance Alerts',
    });

    // Lambda Layer for common dependencies
    const commonLayer = new lambda.LayerVersion(this, 'CommonLayer', {
      code: lambda.Code.fromAsset(path.join(__dirname, '../layers/common')),
      compatibleRuntimes: [lambda.Runtime.PYTHON_3_11],
      description: 'Common dependencies for AssetGuard Lambda functions',
    });

    // Health Evaluation Lambda
    const healthEvaluationLambda = new lambda.Function(this, 'HealthEvaluationLambda', {
      runtime: lambda.Runtime.PYTHON_3_11,
      handler: 'lambda_function.lambda_handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../../backend/health_evaluation')),
      timeout: cdk.Duration.minutes(5),
      memorySize: 512,
      environment: {
        COMPONENTS_TABLE: componentsTable.tableName,
        USAGE_TABLE: usageTable.tableName,
        INSPECTIONS_TABLE: inspectionsTable.tableName,
        ALERTS_TOPIC_ARN: alertsTopic.topicArn,
      },
      layers: [commonLayer],
    });

    componentsTable.grantReadWriteData(healthEvaluationLambda);
    usageTable.grantReadData(healthEvaluationLambda);
    inspectionsTable.grantReadData(healthEvaluationLambda);
    alertsTopic.grantPublish(healthEvaluationLambda);

    // Usage Tracking Lambda
    const usageTrackingLambda = new lambda.Function(this, 'UsageTrackingLambda', {
      runtime: lambda.Runtime.PYTHON_3_11,
      handler: 'lambda_function.lambda_handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../../backend/usage_tracking')),
      timeout: cdk.Duration.minutes(2),
      memorySize: 256,
      environment: {
        COMPONENTS_TABLE: componentsTable.tableName,
        USAGE_TABLE: usageTable.tableName,
      },
      layers: [commonLayer],
    });

    componentsTable.grantReadData(usageTrackingLambda);
    usageTable.grantReadWriteData(usageTrackingLambda);

    // Image Analysis Lambda
    const imageAnalysisLambda = new lambda.Function(this, 'ImageAnalysisLambda', {
      runtime: lambda.Runtime.PYTHON_3_11,
      handler: 'lambda_function.lambda_handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../../backend/image_analysis')),
      timeout: cdk.Duration.minutes(5),
      memorySize: 1024,
      environment: {
        INSPECTIONS_TABLE: inspectionsTable.tableName,
        INSPECTION_IMAGES_BUCKET: inspectionImagesBucket.bucketName,
      },
      layers: [commonLayer],
    });

    inspectionsTable.grantReadWriteData(imageAnalysisLambda);
    inspectionImagesBucket.grantRead(imageAnalysisLambda);
    imageAnalysisLambda.addToRolePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['rekognition:DetectLabels', 'rekognition:DetectText', 'rekognition:DetectCustomLabels'],
        resources: ['*'],
      })
    );

    // Trigger image analysis on S3 upload
    inspectionImagesBucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3notifications.LambdaDestination(imageAnalysisLambda),
      { prefix: 'inspections/' }
    );

    // Maintenance Alerts Lambda
    const maintenanceAlertsLambda = new lambda.Function(this, 'MaintenanceAlertsLambda', {
      runtime: lambda.Runtime.PYTHON_3_11,
      handler: 'lambda_function.lambda_handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../../backend/maintenance_alerts')),
      timeout: cdk.Duration.minutes(2),
      memorySize: 256,
      environment: {
        COMPONENTS_TABLE: componentsTable.tableName,
        MAINTENANCE_SCHEDULE_TABLE: maintenanceScheduleTable.tableName,
        ALERTS_TOPIC_ARN: alertsTopic.topicArn,
      },
      layers: [commonLayer],
    });

    componentsTable.grantReadData(maintenanceAlertsLambda);
    maintenanceScheduleTable.grantReadWriteData(maintenanceAlertsLambda);
    alertsTopic.grantPublish(maintenanceAlertsLambda);

    // Components API Lambda
    const componentsApiLambda = new lambda.Function(this, 'ComponentsApiLambda', {
      runtime: lambda.Runtime.PYTHON_3_11,
      handler: 'lambda_function.lambda_handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../../backend/components_api')),
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        COMPONENTS_TABLE: componentsTable.tableName,
        USAGE_TABLE: usageTable.tableName,
        INSPECTIONS_TABLE: inspectionsTable.tableName,
        MAINTENANCE_SCHEDULE_TABLE: maintenanceScheduleTable.tableName,
      },
      layers: [commonLayer],
    });

    componentsTable.grantReadWriteData(componentsApiLambda);
    usageTable.grantReadData(componentsApiLambda);
    inspectionsTable.grantReadData(componentsApiLambda);
    maintenanceScheduleTable.grantReadData(componentsApiLambda);

    // API Gateway
    const api = new apigateway.RestApi(this, 'AssetGuardApi', {
      restApiName: 'AssetGuard API',
      description: 'API for AssetGuard Systems',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'X-Amz-Date', 'Authorization', 'X-Api-Key'],
      },
    });

    // API Gateway Resources
    const components = api.root.addResource('components');
    components.addMethod('GET', new apigateway.LambdaIntegration(componentsApiLambda));
    components.addMethod('POST', new apigateway.LambdaIntegration(componentsApiLambda));

    const component = components.addResource('{componentId}');
    component.addMethod('GET', new apigateway.LambdaIntegration(componentsApiLambda));
    component.addMethod('PUT', new apigateway.LambdaIntegration(componentsApiLambda));
    component.addMethod('DELETE', new apigateway.LambdaIntegration(componentsApiLambda));

    const usage = api.root.addResource('usage');
    usage.addMethod('POST', new apigateway.LambdaIntegration(usageTrackingLambda));

    const maintenance = api.root.addResource('maintenance');
    maintenance.addMethod('POST', new apigateway.LambdaIntegration(maintenanceAlertsLambda));

    const inspections = api.root.addResource('inspections');
    inspections.addMethod('POST', new apigateway.LambdaIntegration(imageAnalysisLambda));

    // CloudWatch Event Rules
    // Daily health evaluation at 2 AM UTC
    const healthEvaluationRule = new events.Rule(this, 'HealthEvaluationRule', {
      schedule: events.Schedule.cron({ hour: '2', minute: '0' }),
      description: 'Daily health evaluation for all components',
    });
    healthEvaluationRule.addTarget(new targets.LambdaFunction(healthEvaluationLambda));

    // Daily maintenance check at 8 AM UTC
    const maintenanceCheckRule = new events.Rule(this, 'MaintenanceCheckRule', {
      schedule: events.Schedule.cron({ hour: '8', minute: '0' }),
      description: 'Daily check for upcoming maintenance',
    });
    maintenanceCheckRule.addTarget(new targets.LambdaFunction(maintenanceAlertsLambda));

    // Outputs
    new cdk.CfnOutput(this, 'ApiGatewayUrl', {
      value: api.url,
      description: 'API Gateway endpoint URL',
      exportName: 'AssetGuardApiUrl',
    });

    new cdk.CfnOutput(this, 'FrontendDistributionUrl', {
      value: `https://${frontendDistribution.distributionDomainName}`,
      description: 'CloudFront distribution URL for frontend',
      exportName: 'AssetGuardFrontendUrl',
    });

    new cdk.CfnOutput(this, 'FrontendDistributionId', {
      value: frontendDistribution.distributionId,
      description: 'CloudFront distribution ID',
      exportName: 'AssetGuardFrontendDistributionId',
    });

    new cdk.CfnOutput(this, 'FrontendBucketName', {
      value: frontendBucket.bucketName,
      description: 'S3 bucket name for frontend',
      exportName: 'AssetGuardFrontendBucket',
    });

    new cdk.CfnOutput(this, 'InspectionImagesBucketName', {
      value: inspectionImagesBucket.bucketName,
      description: 'S3 bucket for inspection images',
      exportName: 'AssetGuardInspectionBucket',
    });

    new cdk.CfnOutput(this, 'AlertsTopicArn', {
      value: alertsTopic.topicArn,
      description: 'SNS topic ARN for maintenance alerts',
      exportName: 'AssetGuardAlertsTopic',
    });
  }
}
