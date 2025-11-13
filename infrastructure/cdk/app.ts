#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { AssetGuardStack } from './lib/assetguard-stack';

const app = new cdk.App();

new AssetGuardStack(app, 'AssetGuardStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'AssetGuard Systems - Asset Component Health Tracking & Maintenance Alerts',
});

