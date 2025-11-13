import json
import boto3
from datetime import datetime, timedelta
from decimal import Decimal
import os

dynamodb = boto3.resource('dynamodb')
sns = boto3.client('sns')

COMPONENTS_TABLE = os.environ.get('COMPONENTS_TABLE')
MAINTENANCE_SCHEDULE_TABLE = os.environ.get('MAINTENANCE_SCHEDULE_TABLE')
ALERTS_TOPIC_ARN = os.environ.get('ALERTS_TOPIC_ARN')

def schedule_maintenance(component_id, maintenance_type, scheduled_date, priority='medium'):
    """
    Schedule maintenance for a component
    """
    schedule_table = dynamodb.Table(MAINTENANCE_SCHEDULE_TABLE)
    
    schedule_id = f"{component_id}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    
    schedule_table.put_item(
        Item={
            'scheduleId': schedule_id,
            'componentId': component_id,
            'maintenanceType': maintenance_type,
            'scheduledDate': scheduled_date,
            'priority': priority,
            'status': 'scheduled',
            'createdAt': datetime.utcnow().isoformat(),
            'updatedAt': datetime.utcnow().isoformat()
        }
    )
    
    return schedule_id

def send_maintenance_alert(component, schedule, alert_type='scheduled'):
    """
    Send maintenance alert via SNS
    """
    message = {
        'alertType': alert_type,
        'componentId': component.get('componentId'),
        'componentName': component.get('componentName'),
        'assetId': component.get('assetId'),
        'maintenanceType': schedule.get('maintenanceType'),
        'scheduledDate': schedule.get('scheduledDate'),
        'priority': schedule.get('priority'),
        'healthScore': float(component.get('healthScore', 0)),
        'timestamp': datetime.utcnow().isoformat()
    }
    
    subject = f"Maintenance Alert: {component.get('componentName', component.get('componentId'))}"
    
    sns.publish(
        TopicArn=ALERTS_TOPIC_ARN,
        Subject=subject,
        Message=json.dumps(message, default=str)
    )

def check_upcoming_maintenance():
    """
    Check for maintenance due in the next 7 days
    """
    schedule_table = dynamodb.Table(MAINTENANCE_SCHEDULE_TABLE)
    components_table = dynamodb.Table(COMPONENTS_TABLE)
    
    # Get all scheduled maintenance
    response = schedule_table.scan(
        FilterExpression='#s = :status',
        ExpressionAttributeNames={'#s': 'status'},
        ExpressionAttributeValues={':status': 'scheduled'}
    )
    
    schedules = response.get('Items', [])
    today = datetime.utcnow().date()
    week_from_now = today + timedelta(days=7)
    
    alerts_sent = []
    
    for schedule in schedules:
        scheduled_date_str = schedule.get('scheduledDate')
        if scheduled_date_str:
            scheduled_date = datetime.fromisoformat(scheduled_date_str.replace('Z', '+00:00')).date()
            
            # Check if maintenance is due soon
            if scheduled_date <= week_from_now:
                component_id = schedule.get('componentId')
                component = components_table.get_item(
                    Key={'componentId': component_id}
                ).get('Item')
                
                if component:
                    send_maintenance_alert(component, schedule, 'upcoming')
                    alerts_sent.append({
                        'componentId': component_id,
                        'scheduleId': schedule.get('scheduleId'),
                        'scheduledDate': scheduled_date_str
                    })
    
    return alerts_sent

def lambda_handler(event, context):
    """
    Handle maintenance scheduling and alerts
    """
    try:
        # Handle CloudWatch scheduled event
        if 'source' in event and event['source'] == 'aws.events':
            # Periodic check for upcoming maintenance
            alerts = check_upcoming_maintenance()
            return {
                'statusCode': 200,
                'body': json.dumps({
                    'message': 'Maintenance check completed',
                    'alertsSent': len(alerts),
                    'alerts': alerts
                }, default=str)
            }
        
        # Handle API request
        body = json.loads(event.get('body', '{}'))
        action = body.get('action')
        
        if action == 'schedule':
            component_id = body.get('componentId')
            maintenance_type = body.get('maintenanceType', 'inspection')
            scheduled_date = body.get('scheduledDate')
            priority = body.get('priority', 'medium')
            
            if not component_id or not scheduled_date:
                return {
                    'statusCode': 400,
                    'body': json.dumps({'error': 'componentId and scheduledDate are required'})
                }
            
            # Get component
            components_table = dynamodb.Table(COMPONENTS_TABLE)
            component = components_table.get_item(
                Key={'componentId': component_id}
            ).get('Item')
            
            if not component:
                return {
                    'statusCode': 404,
                    'body': json.dumps({'error': 'Component not found'})
                }
            
            # Schedule maintenance
            schedule_id = schedule_maintenance(component_id, maintenance_type, scheduled_date, priority)
            
            # Get schedule details
            schedule_table = dynamodb.Table(MAINTENANCE_SCHEDULE_TABLE)
            schedule = schedule_table.get_item(
                Key={'scheduleId': schedule_id}
            ).get('Item')
            
            # Send alert
            send_maintenance_alert(component, schedule, 'scheduled')
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'message': 'Maintenance scheduled successfully',
                    'scheduleId': schedule_id,
                    'schedule': schedule
                }, default=str)
            }
        
        elif action == 'complete':
            schedule_id = body.get('scheduleId')
            notes = body.get('notes', '')
            
            if not schedule_id:
                return {
                    'statusCode': 400,
                    'body': json.dumps({'error': 'scheduleId is required'})
                }
            
            schedule_table = dynamodb.Table(MAINTENANCE_SCHEDULE_TABLE)
            schedule_table.update_item(
                Key={'scheduleId': schedule_id},
                UpdateExpression='SET #s = :status, notes = :notes, completedAt = :ca, updatedAt = :ua',
                ExpressionAttributeNames={'#s': 'status'},
                ExpressionAttributeValues={
                    ':status': 'completed',
                    ':notes': notes,
                    ':ca': datetime.utcnow().isoformat(),
                    ':ua': datetime.utcnow().isoformat()
                }
            )
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'message': 'Maintenance marked as completed',
                    'scheduleId': schedule_id
                })
            }
        
        else:
            return {
                'statusCode': 400,
                'body': json.dumps({'error': 'Invalid action. Use "schedule" or "complete"'})
            }
    
    except Exception as e:
        print(f"Error in maintenance alerts: {str(e)}")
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

