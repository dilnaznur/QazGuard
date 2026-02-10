import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import { Construct } from 'constructs';

export class QazVerifyStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ============================================
    // S3 BUCKETS
    // ============================================

    const uploadBucket = new s3.Bucket(this, 'UploadBucket', {
      bucketName: `qazverify-uploads-${this.account}`,
      lifecycleRules: [
        {
          expiration: cdk.Duration.days(1),
        },
      ],
      cors: [
        {
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
        },
      ],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // ============================================
    // DYNAMODB TABLES
    // ============================================

    const jobsTable = new dynamodb.Table(this, 'JobsTable', {
      tableName: 'qazverify-jobs',
      partitionKey: { name: 'jobId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const reportsTable = new dynamodb.Table(this, 'ReportsTable', {
      tableName: 'qazverify-reports',
      partitionKey: { name: 'jobId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ============================================
    // IAM ROLE FOR LAMBDA
    // ============================================

    const lambdaRole = new iam.Role(this, 'LambdaExecutionRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    // Grant permissions
    uploadBucket.grantReadWrite(lambdaRole);
    jobsTable.grantReadWriteData(lambdaRole);
    reportsTable.grantReadWriteData(lambdaRole);

    // Bedrock permissions
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['bedrock:InvokeModel'],
        resources: ['*'],
      })
    );

    // Textract permissions
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['textract:DetectDocumentText', 'textract:AnalyzeDocument'],
        resources: ['*'],
      })
    );

    // Transcribe permissions
    lambdaRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['transcribe:StartTranscriptionJob', 'transcribe:GetTranscriptionJob'],
        resources: ['*'],
      })
    );

    // ============================================
    // LAMBDA FUNCTIONS
    // ============================================

    const lambdaEnv = {
      UPLOAD_BUCKET_NAME: uploadBucket.bucketName,
      JOBS_TABLE_NAME: jobsTable.tableName,
      REPORTS_TABLE_NAME: reportsTable.tableName,
      AWS_REGION: this.region,
    };

    const analyzeTextLambda = new lambda.Function(this, 'AnalyzeTextFunction', {
      functionName: 'qazverify-analyze-text',
      runtime: lambda.Runtime.NODEJS_20_X,
      code: lambda.Code.fromAsset('../backend/dist'),
      handler: 'handlers/analyze-text.handler',
      timeout: cdk.Duration.seconds(60),
      memorySize: 1024,
      environment: lambdaEnv,
      role: lambdaRole,
    });

    const analyzeLinkLambda = new lambda.Function(this, 'AnalyzeLinkFunction', {
      functionName: 'qazverify-analyze-link',
      runtime: lambda.Runtime.NODEJS_20_X,
      code: lambda.Code.fromAsset('../backend/dist'),
      handler: 'handlers/analyze-link.handler',
      timeout: cdk.Duration.seconds(60),
      memorySize: 512,
      environment: lambdaEnv,
      role: lambdaRole,
    });

    const presignedUploadLambda = new lambda.Function(this, 'PresignedUploadFunction', {
      functionName: 'qazverify-presigned-upload',
      runtime: lambda.Runtime.NODEJS_20_X,
      code: lambda.Code.fromAsset('../backend/dist'),
      handler: 'handlers/presigned-upload.handler',
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: lambdaEnv,
      role: lambdaRole,
    });

    const getStatusLambda = new lambda.Function(this, 'GetStatusFunction', {
      functionName: 'qazverify-get-status',
      runtime: lambda.Runtime.NODEJS_20_X,
      code: lambda.Code.fromAsset('../backend/dist'),
      handler: 'handlers/get-status.handler',
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      environment: lambdaEnv,
      role: lambdaRole,
    });

    // ============================================
    // API GATEWAY
    // ============================================

    const api = new apigateway.RestApi(this, 'QazVerifyApi', {
      restApiName: 'QazVerify API',
      description: 'Anti-fraud detection API',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    const analyzeResource = api.root.addResource('analyze');

    analyzeResource
      .addResource('text')
      .addMethod('POST', new apigateway.LambdaIntegration(analyzeTextLambda));

    analyzeResource
      .addResource('link')
      .addMethod('POST', new apigateway.LambdaIntegration(analyzeLinkLambda));

    analyzeResource
      .addResource('status')
      .addResource('{jobId}')
      .addMethod('GET', new apigateway.LambdaIntegration(getStatusLambda));

    api.root
      .addResource('upload')
      .addResource('presigned')
      .addMethod('POST', new apigateway.LambdaIntegration(presignedUploadLambda));

    // ============================================
    // ECS CLUSTER FOR WEBSOCKET SERVER
    // ============================================

    const vpc = new ec2.Vpc(this, 'QazVerifyVPC', {
      maxAzs: 2,
      natGateways: 1,
    });

    const cluster = new ecs.Cluster(this, 'QazVerifyCluster', {
      vpc,
      clusterName: 'qazverify-cluster',
    });

    const taskDefinition = new ecs.FargateTaskDefinition(this, 'WSServerTaskDef', {
      memoryLimitMiB: 1024,
      cpu: 512,
    });

    // Grant Transcribe permissions to task role
    taskDefinition.taskRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['transcribe:StartStreamTranscription'],
        resources: ['*'],
      })
    );

    const container = taskDefinition.addContainer('WSServerContainer', {
      image: ecs.ContainerImage.fromAsset('../ws-server'),
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: 'qazverify-ws' }),
      environment: {
        PORT: '8080',
        AWS_REGION: this.region,
      },
    });

    container.addPortMappings({ containerPort: 8080 });

    const service = new ecs.FargateService(this, 'WSServerService', {
      cluster,
      taskDefinition,
      desiredCount: 1,
      assignPublicIp: true,
    });

    const lb = new elbv2.ApplicationLoadBalancer(this, 'WSServerLB', {
      vpc,
      internetFacing: true,
    });

    const listener = lb.addListener('WSServerListener', {
      port: 80,
    });

    listener.addTargets('WSServerTarget', {
      port: 8080,
      targets: [service],
      healthCheck: {
        path: '/health',
        interval: cdk.Duration.seconds(30),
      },
    });

    // ============================================
    // OUTPUTS
    // ============================================

    new cdk.CfnOutput(this, 'ApiEndpoint', {
      value: api.url,
      description: 'API Gateway endpoint URL',
    });

    new cdk.CfnOutput(this, 'WebSocketEndpoint', {
      value: `ws://${lb.loadBalancerDnsName}`,
      description: 'WebSocket server endpoint',
    });

    new cdk.CfnOutput(this, 'UploadBucketName', {
      value: uploadBucket.bucketName,
      description: 'S3 upload bucket name',
    });
  }
}
