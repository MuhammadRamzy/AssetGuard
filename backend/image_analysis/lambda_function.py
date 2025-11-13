import json
import boto3
from datetime import datetime
from decimal import Decimal
import os

s3 = boto3.client('s3')
rekognition = boto3.client('rekognition')
dynamodb = boto3.resource('dynamodb')

INSPECTIONS_TABLE = os.environ.get('INSPECTIONS_TABLE')
S3_BUCKET = os.environ.get('INSPECTION_IMAGES_BUCKET')

# Custom labels for component inspection
CUSTOM_LABELS = {
    'crack': {'severity': 'critical', 'confidence_threshold': 70},
    'corrosion': {'severity': 'major', 'confidence_threshold': 70},
    'wear': {'severity': 'medium', 'confidence_threshold': 60},
    'damage': {'severity': 'critical', 'confidence_threshold': 70},
    'rust': {'severity': 'major', 'confidence_threshold': 70},
    'deformation': {'severity': 'critical', 'confidence_threshold': 75}
}

def analyze_image_with_rekognition(bucket, key):
    """
    Analyze inspection image using Amazon Rekognition
    """
    try:
        # Detect labels (general object detection)
        label_response = rekognition.detect_labels(
            Image={'S3Object': {'Bucket': bucket, 'Name': key}},
            MaxLabels=10,
            MinConfidence=50
        )
        
        # Detect custom labels (if model is trained)
        custom_labels = []
        try:
            custom_response = rekognition.detect_custom_labels(
                Image={'S3Object': {'Bucket': bucket, 'Name': key}},
                MinConfidence=50
            )
            custom_labels = custom_response.get('CustomLabels', [])
        except:
            # Custom labels model may not be available
            pass
        
        # Detect text (for labels, serial numbers, etc.)
        text_response = rekognition.detect_text(
            Image={'S3Object': {'Bucket': bucket, 'Name': key}}
        )
        
        # Analyze for specific issues
        issues_detected = []
        
        # Check general labels for issues
        for label in label_response.get('Labels', []):
            label_name = label['Name'].lower()
            confidence = label['Confidence']
            
            for issue_type, config in CUSTOM_LABELS.items():
                if issue_type in label_name and confidence >= config['confidence_threshold']:
                    issues_detected.append({
                        'type': issue_type,
                        'severity': config['severity'],
                        'confidence': confidence,
                        'detectionMethod': 'label_detection'
                    })
        
        # Check custom labels
        for custom_label in custom_labels:
            label_name = custom_label['Name'].lower()
            confidence = custom_label['Confidence']
            
            for issue_type, config in CUSTOM_LABELS.items():
                if issue_type in label_name and confidence >= config['confidence_threshold']:
                    issues_detected.append({
                        'type': issue_type,
                        'severity': config['severity'],
                        'confidence': confidence,
                        'detectionMethod': 'custom_label'
                    })
        
        # Extract text
        detected_text = []
        for text_detection in text_response.get('TextDetections', []):
            if text_detection['Type'] == 'LINE':
                detected_text.append(text_detection['DetectedText'])
        
        return {
            'labels': label_response.get('Labels', []),
            'customLabels': custom_labels,
            'issuesDetected': issues_detected,
            'detectedText': detected_text,
            'analysisTimestamp': datetime.utcnow().isoformat()
        }
    
    except Exception as e:
        print(f"Error in Rekognition analysis: {str(e)}")
        raise

def lambda_handler(event, context):
    """
    Process inspection image uploads and analyze with Rekognition
    """
    try:
        # Handle S3 event trigger
        if 'Records' in event:
            record = event['Records'][0]
            bucket = record['s3']['bucket']['name']
            key = record['s3']['object']['key']
            
            # Extract component ID from key (format: inspections/{componentId}/{timestamp}.jpg)
            parts = key.split('/')
            if len(parts) >= 3:
                component_id = parts[1]
            else:
                return {
                    'statusCode': 400,
                    'body': json.dumps({'error': 'Invalid S3 key format'})
                }
        else:
            # Handle direct API call
            body = json.loads(event.get('body', '{}'))
            bucket = body.get('bucket', S3_BUCKET)
            key = body.get('key')
            component_id = body.get('componentId')
            
            if not key or not component_id:
                return {
                    'statusCode': 400,
                    'body': json.dumps({'error': 'key and componentId are required'})
                }
        
        # Analyze image
        analysis_result = analyze_image_with_rekognition(bucket, key)
        
        # Store inspection results in DynamoDB
        inspections_table = dynamodb.Table(INSPECTIONS_TABLE)
        
        inspection_id = f"{component_id}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
        
        inspection_record = {
            'componentId': component_id,
            'inspectionId': inspection_id,
            'timestamp': datetime.utcnow().isoformat(),
            'imageS3Bucket': bucket,
            'imageS3Key': key,
            'imageUrl': f"https://{bucket}.s3.amazonaws.com/{key}",
            'analysisResult': json.loads(json.dumps(analysis_result, default=str)),
            'issuesDetected': analysis_result['issuesDetected'],
            'status': 'analyzed'
        }
        
        # Convert to DynamoDB format
        db_item = json.loads(json.dumps(inspection_record, default=str), parse_float=Decimal)
        
        inspections_table.put_item(Item=db_item)
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Image analysis completed',
                'inspectionId': inspection_id,
                'analysis': analysis_result,
                'inspection': inspection_record
            }, default=str)
        }
    
    except Exception as e:
        print(f"Error in image analysis: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': str(e)
            })
        }

