import json
import boto3
from datetime import datetime
from decimal import Decimal
import os

dynamodb = boto3.resource('dynamodb')

COMPONENTS_TABLE = os.environ.get('COMPONENTS_TABLE')
USAGE_TABLE = os.environ.get('USAGE_TABLE')

def update_usage_metrics(component_id, cycles, temperature=None, load=None, vibration=None):
    """
    Update usage metrics for a component
    """
    usage_table = dynamodb.Table(USAGE_TABLE)
    
    # Get current usage data
    response = usage_table.query(
        KeyConditionExpression='componentId = :cid',
        ExpressionAttributeValues={':cid': component_id},
        ScanIndexForward=False,
        Limit=1
    )
    
    current_data = response.get('Items', [{}])[0]
    
    # Calculate new metrics
    total_cycles = current_data.get('totalCycles', 0) + cycles
    days_in_service = current_data.get('daysInService', 0)
    
    # Update temperature metrics
    if temperature is not None:
        temp_readings = current_data.get('temperatureReadings', [])
        temp_readings.append({
            'value': Decimal(str(temperature)),
            'timestamp': datetime.utcnow().isoformat()
        })
        # Keep only last 1000 readings
        temp_readings = temp_readings[-1000:]
        avg_temp = sum(float(r['value']) for r in temp_readings) / len(temp_readings)
    else:
        temp_readings = current_data.get('temperatureReadings', [])
        avg_temp = current_data.get('averageTemperature', 0)
    
    # Update load metrics
    if load is not None:
        load_readings = current_data.get('loadReadings', [])
        load_readings.append({
            'value': Decimal(str(load)),
            'timestamp': datetime.utcnow().isoformat()
        })
        load_readings = load_readings[-1000:]
        avg_load = sum(float(r['value']) for r in load_readings) / len(load_readings)
    else:
        load_readings = current_data.get('loadReadings', [])
        avg_load = current_data.get('averageLoad', 0)
    
    # Update vibration metrics
    if vibration is not None:
        vib_readings = current_data.get('vibrationReadings', [])
        vib_readings.append({
            'value': Decimal(str(vibration)),
            'timestamp': datetime.utcnow().isoformat()
        })
        vib_readings = vib_readings[-1000:]
        avg_vibration = sum(float(r['value']) for r in vib_readings) / len(vib_readings)
    else:
        vib_readings = current_data.get('vibrationReadings', [])
        avg_vibration = current_data.get('averageVibration', 0)
    
    # Calculate average cycles per day
    if days_in_service > 0:
        avg_cycles_per_day = total_cycles / days_in_service
    else:
        avg_cycles_per_day = cycles
    
    # Update or create usage record
    usage_table.put_item(
        Item={
            'componentId': component_id,
            'timestamp': datetime.utcnow().isoformat(),
            'totalCycles': Decimal(str(total_cycles)),
            'daysInService': days_in_service + (1 if cycles > 0 else 0),
            'averageCyclesPerDay': Decimal(str(avg_cycles_per_day)),
            'averageTemperature': Decimal(str(avg_temp)),
            'averageLoad': Decimal(str(avg_load)),
            'averageVibration': Decimal(str(avg_vibration)),
            'temperatureReadings': temp_readings[:100],  # Store last 100 for reference
            'loadReadings': load_readings[:100],
            'vibrationReadings': vib_readings[:100],
            'lastUpdated': datetime.utcnow().isoformat()
        }
    )
    
    return {
        'componentId': component_id,
        'totalCycles': total_cycles,
        'averageTemperature': float(avg_temp),
        'averageLoad': float(avg_load),
        'averageVibration': float(avg_vibration)
    }

def lambda_handler(event, context):
    """
    Handle usage tracking updates from API Gateway or IoT devices
    """
    try:
        body = json.loads(event.get('body', '{}'))
        
        component_id = body.get('componentId')
        cycles = body.get('cycles', 0)
        temperature = body.get('temperature')
        load = body.get('load')
        vibration = body.get('vibration')
        
        if not component_id:
            return {
                'statusCode': 400,
                'body': json.dumps({'error': 'componentId is required'})
            }
        
        # Verify component exists
        components_table = dynamodb.Table(COMPONENTS_TABLE)
        component = components_table.get_item(
            Key={'componentId': component_id}
        ).get('Item')
        
        if not component:
            return {
                'statusCode': 404,
                'body': json.dumps({'error': 'Component not found'})
            }
        
        # Update usage metrics
        result = update_usage_metrics(component_id, cycles, temperature, load, vibration)
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'message': 'Usage data updated successfully',
                'data': result
            }, default=str)
        }
    
    except Exception as e:
        print(f"Error in usage tracking: {str(e)}")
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

