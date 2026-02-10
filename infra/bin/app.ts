#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { QazVerifyStack } from '../lib/qazverify-stack';

const app = new cdk.App();

new QazVerifyStack(app, 'QazVerifyStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'QazVerify Anti-Fraud Detection Service Infrastructure'
});
