import json
import boto3
from datetime import datetime
from decimal import Decimal
import os

dynamodb = boto3.resource('dynamodb')

COMPONENTS_TABLE = os.environ.get('COMPONENTS_TABLE')
USAGE_TABLE = os.environ.get('USAGE_TABLE')
INSPECTIONS_TABLE = os.environ.get('INSPECTIONS_TABLE')
MAINTENANCE_SCHEDULE_TABLE = os.environ.get('MAINTENANCE_SCHEDULE_TABLE')

def decimal_default(obj):
    """Convert Decimal to float for JSON serialization"""
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def lambda_handler(event, context):
    """
    Handle component CRUD operations
    """
    try:
        http_method = event.get('httpMethod', event.get('requestContext', {}).get('http', {}).get('method', 'GET'))
        path = event.get('path', '')
        path_parameters = event.get('pathParameters') or {}
        body = json.loads(event.get('body', '{}')) if event.get('body') else {}
        
        components_table = dynamodb.Table(COMPONENTS_TABLE)
        
        # GET /components - List all components
        if http_method == 'GET' and not path_parameters.get('componentId'):
            response = components_table.scan()
            components = response.get('Items', [])
            
            # Get usage and health data for each component
            usage_table = dynamodb.Table(USAGE_TABLE)
            for component in components:
                component_id = component.get('componentId')
                
                # Get latest usage
                usage_response = usage_table.query(
                    KeyConditionExpression='componentId = :cid',
                    ExpressionAttributeValues={':cid': component_id},
                    ScanIndexForward=False,
                    Limit=1
                )
                if usage_response.get('Items'):
                    component['usage'] = usage_response['Items'][0]
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'components': components
                }, default=decimal_default)
            }
        
        # GET /components/{componentId} - Get single component
        elif http_method == 'GET' and path_parameters.get('componentId'):
            component_id = path_parameters.get('componentId')
            component = components_table.get_item(
                Key={'componentId': component_id}
            ).get('Item')
            
            if not component:
                return {
                    'statusCode': 404,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({'error': 'Component not found'})
                }
            
            # Get related data
            usage_table = dynamodb.Table(USAGE_TABLE)
            inspections_table = dynamodb.Table(INSPECTIONS_TABLE)
            schedule_table = dynamodb.Table(MAINTENANCE_SCHEDULE_TABLE)
            
            # Usage data
            usage_response = usage_table.query(
                KeyConditionExpression='componentId = :cid',
                ExpressionAttributeValues={':cid': component_id},
                ScanIndexForward=False,
                Limit=1
            )
            component['usage'] = usage_response.get('Items', [{}])[0] if usage_response.get('Items') else {}
            
            # Inspections
            inspections_response = inspections_table.query(
                KeyConditionExpression='componentId = :cid',
                ExpressionAttributeValues={':cid': component_id},
                ScanIndexForward=False,
                Limit=10
            )
            component['inspections'] = inspections_response.get('Items', [])
            
            # Maintenance schedules
            schedule_response = schedule_table.scan(
                FilterExpression='componentId = :cid',
                ExpressionAttributeValues={':cid': component_id}
            )
            component['maintenanceSchedules'] = schedule_response.get('Items', [])
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps(component, default=decimal_default)
            }
        
        # POST /components - Create component
        elif http_method == 'POST':
            component_id = body.get('componentId') or f"COMP_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
            component_name = body.get('componentName')
            asset_id = body.get('assetId')
            component_type = body.get('componentType')
            installation_date = body.get('installationDate', datetime.utcnow().isoformat())
            expected_lifespan_cycles = body.get('expectedLifespanCycles', 10000)
            expected_lifespan_days = body.get('expectedLifespanDays', 365)
            
            if not component_name or not asset_id:
                return {
                    'statusCode': 400,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({'error': 'componentName and assetId are required'})
                }
            
            component = {
                'componentId': component_id,
                'componentName': component_name,
                'assetId': asset_id,
                'componentType': component_type,
                'installationDate': installation_date,
                'expectedLifespanCycles': Decimal(str(expected_lifespan_cycles)),
                'expectedLifespanDays': Decimal(str(expected_lifespan_days)),
                'status': 'active',
                'createdAt': datetime.utcnow().isoformat(),
                'updatedAt': datetime.utcnow().isoformat()
            }
            
            components_table.put_item(Item=component)
            
            return {
                'statusCode': 201,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'message': 'Component created successfully',
                    'component': component
                }, default=decimal_default)
            }
        
        # PUT /components/{componentId} - Update component
        elif http_method == 'PUT' and path_parameters.get('componentId'):
            component_id = path_parameters.get('componentId')
            
            # Get existing component
            existing = components_table.get_item(
                Key={'componentId': component_id}
            ).get('Item')
            
            if not existing:
                return {
                    'statusCode': 404,
                    'headers': {
                        'Content-Type': 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    },
                    'body': json.dumps({'error': 'Component not found'})
                }
            
            # Update fields
            update_expression = 'SET updatedAt = :ua'
            expression_values = {':ua': datetime.utcnow().isoformat()}
            
            if 'componentName' in body:
                update_expression += ', componentName = :cn'
                expression_values[':cn'] = body['componentName']
            if 'status' in body:
                update_expression += ', #s = :status'
                expression_values[':status'] = body['status']
            if 'expectedLifespanCycles' in body:
                update_expression += ', expectedLifespanCycles = :elc'
                expression_values[':elc'] = Decimal(str(body['expectedLifespanCycles']))
            
            components_table.update_item(
                Key={'componentId': component_id},
                UpdateExpression=update_expression,
                ExpressionAttributeValues=expression_values,
                ExpressionAttributeNames={'#s': 'status'}
            )
            
            # Get updated component
            updated = components_table.get_item(
                Key={'componentId': component_id}
            ).get('Item')
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'message': 'Component updated successfully',
                    'component': updated
                }, default=decimal_default)
            }
        
        # DELETE /components/{componentId}
        elif http_method == 'DELETE' and path_parameters.get('componentId'):
            component_id = path_parameters.get('componentId')
            
            components_table.delete_item(
                Key={'componentId': component_id}
            )
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'message': 'Component deleted successfully'
                })
            }
        
        else:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({'error': 'Invalid request'})
            }
    
    except Exception as e:
        print(f"Error in components API: {str(e)}")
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

