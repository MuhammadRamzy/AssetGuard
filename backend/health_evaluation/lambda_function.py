import json
import boto3
from datetime import datetime, timedelta
from decimal import Decimal
import os

dynamodb = boto3.resource('dynamodb')
sns = boto3.client('sns')

COMPONENTS_TABLE = os.environ.get('COMPONENTS_TABLE')
USAGE_TABLE = os.environ.get('USAGE_TABLE')
INSPECTIONS_TABLE = os.environ.get('INSPECTIONS_TABLE')
ALERTS_TOPIC_ARN = os.environ.get('ALERTS_TOPIC_ARN')

def calculate_health_score(component, usage_data, inspection_data):
    """
    Calculate component health score based on:
    - Usage cycles vs expected lifespan
    - Stress factors (temperature, load, vibration)
    - Inspection results
    """
    health_score = 100.0
    
    # Base calculation from usage cycles
    if component.get('expectedLifespanCycles'):
        cycles_used = usage_data.get('totalCycles', 0)
        expected_cycles = component.get('expectedLifespanCycles', 1)
        cycle_usage_percent = (cycles_used / expected_cycles) * 100
        health_score -= min(cycle_usage_percent, 50)  # Max 50% reduction
    
    # Stress factor impact
    avg_temp = usage_data.get('averageTemperature', 0)
    avg_load = usage_data.get('averageLoad', 0)
    avg_vibration = usage_data.get('averageVibration', 0)
    
    # Normalize stress factors (assuming thresholds)
    temp_stress = max(0, (avg_temp - 70) / 30) * 10  # Penalty if > 70°C
    load_stress = max(0, (avg_load - 80) / 20) * 10  # Penalty if > 80%
    vib_stress = max(0, (avg_vibration - 5) / 5) * 10  # Penalty if > 5
    
    health_score -= min(temp_stress + load_stress + vib_stress, 30)
    
    # Inspection impact
    if inspection_data:
        issues = inspection_data.get('issuesDetected', [])
        critical_issues = len([i for i in issues if i.get('severity') == 'critical'])
        major_issues = len([i for i in issues if i.get('severity') == 'major'])
        
        health_score -= (critical_issues * 20) + (major_issues * 10)
    
    return max(0, min(100, health_score))

def calculate_remaining_lifespan(component, usage_data, health_score):
    """
    Calculate remaining lifespan in cycles and days
    """
    expected_cycles = component.get('expectedLifespanCycles', 0)
    cycles_used = usage_data.get('totalCycles', 0)
    
    # Adjust based on health score
    health_factor = health_score / 100
    adjusted_remaining_cycles = (expected_cycles - cycles_used) * health_factor
    
    # Estimate days based on average cycles per day
    avg_cycles_per_day = usage_data.get('averageCyclesPerDay', 1)
    if avg_cycles_per_day > 0:
        remaining_days = adjusted_remaining_cycles / avg_cycles_per_day
    else:
        remaining_days = 0
    
    return {
        'remainingCycles': max(0, adjusted_remaining_cycles),
        'remainingDays': max(0, remaining_days)
    }

def check_maintenance_thresholds(component, health_score, remaining_lifespan):
    """
    Determine if maintenance is needed based on thresholds
    """
    alerts = []
    
    # Critical threshold (< 20% health)
    if health_score < 20:
        alerts.append({
            'type': 'critical',
            'message': f"Component {component.get('componentId')} has critical health issues. Immediate maintenance required.",
            'priority': 'high'
        })
    # Warning threshold (< 40% health)
    elif health_score < 40:
        alerts.append({
            'type': 'warning',
            'message': f"Component {component.get('componentId')} health is below threshold. Schedule maintenance soon.",
            'priority': 'medium'
        })
    
    # Lifespan threshold (< 10% remaining)
    if remaining_lifespan.get('remainingCycles', 0) < component.get('expectedLifespanCycles', 0) * 0.1:
        alerts.append({
            'type': 'lifespan',
            'message': f"Component {component.get('componentId')} is nearing end of expected lifespan.",
            'priority': 'medium'
        })
    
    return alerts

def lambda_handler(event, context):
    """
    Main Lambda handler for health evaluation
    """
    try:
        components_table = dynamodb.Table(COMPONENTS_TABLE)
        usage_table = dynamodb.Table(USAGE_TABLE)
        inspections_table = dynamodb.Table(INSPECTIONS_TABLE)
        
        # Get all active components
        response = components_table.scan(
            FilterExpression='attribute_exists(status) AND #s = :active',
            ExpressionAttributeNames={'#s': 'status'},
            ExpressionAttributeValues={':active': 'active'}
        )
        
        components = response.get('Items', [])
        evaluations = []
        
        for component in components:
            component_id = component.get('componentId')
            
            # Get usage data
            usage_response = usage_table.query(
                KeyConditionExpression='componentId = :cid',
                ExpressionAttributeValues={':cid': component_id},
                ScanIndexForward=False,
                Limit=1
            )
            usage_data = usage_response.get('Items', [{}])[0]
            
            # Get latest inspection
            inspection_response = inspections_table.query(
                KeyConditionExpression='componentId = :cid',
                ExpressionAttributeValues={':cid': component_id},
                ScanIndexForward=False,
                Limit=1
            )
            inspection_data = inspection_response.get('Items', [{}])[0]
            
            # Calculate health metrics
            health_score = calculate_health_score(component, usage_data, inspection_data)
            remaining_lifespan = calculate_remaining_lifespan(component, usage_data, health_score)
            alerts = check_maintenance_thresholds(component, health_score, remaining_lifespan)
            
            # Update component with health metrics
            components_table.update_item(
                Key={'componentId': component_id},
                UpdateExpression='SET healthScore = :hs, remainingCycles = :rc, remainingDays = :rd, lastEvaluated = :le',
                ExpressionAttributeValues={
                    ':hs': Decimal(str(health_score)),
                    ':rc': Decimal(str(remaining_lifespan['remainingCycles'])),
                    ':rd': Decimal(str(remaining_lifespan['remainingDays'])),
                    ':le': datetime.utcnow().isoformat()
                }
            )
            
            # Send alerts if needed
            for alert in alerts:
                sns.publish(
                    TopicArn=ALERTS_TOPIC_ARN,
                    Subject=f"Maintenance Alert: {alert['type'].upper()}",
                    Message=json.dumps({
                        'componentId': component_id,
                        'componentName': component.get('componentName'),
                        'alert': alert,
                        'healthScore': health_score,
                        'timestamp': datetime.utcnow().isoformat()
                    }, default=str)
                )
            
            evaluations.append({
                'componentId': component_id,
                'healthScore': health_score,
                'remainingLifespan': remaining_lifespan,
                'alerts': alerts
            })
        
        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'Health evaluation completed',
                'evaluations': evaluations,
                'timestamp': datetime.utcnow().isoformat()
            }, default=str)
        }
    
    except Exception as e:
        print(f"Error in health evaluation: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({
                'error': str(e)
            })
        }

