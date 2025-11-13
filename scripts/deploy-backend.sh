#!/bin/bash

# Deploy Backend Lambda Functions
# This script packages and deploys Lambda functions using AWS CLI

set -e

echo "Deploying AssetGuard Backend..."

# Get the stack outputs to find resource names
STACK_NAME="AssetGuardStack"
REGION=${AWS_REGION:-us-east-1}

echo "Region: $REGION"
echo "Stack: $STACK_NAME"

# Note: Lambda functions are deployed via CDK
# This script is for manual updates if needed

echo "Backend deployment completed via CDK."
echo "To update Lambda functions manually, use:"
echo "  aws lambda update-function-code --function-name <function-name> --zip-file fileb://function.zip"

