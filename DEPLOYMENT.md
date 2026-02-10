# QazVerify - Deployment Guide

## Prerequisites

1. **AWS Account** with $5k credits
2. **AWS CLI** configured with appropriate credentials
3. **Node.js** 20.x or higher
4. **AWS CDK** 2.x installed globally: `npm install -g aws-cdk`
5. **Docker** (for building WebSocket server container)
6. **Vercel Account** (for frontend deployment)

## Architecture Overview

```
Frontend (Vercel) → API Gateway → Lambda Functions → AWS Services
                  ↘ WebSocket Server (ECS) → Transcribe Streaming
```

## Step 1: Initial Setup

```bash
# Clone repository
cd QazVerify

# Install dependencies for all workspaces
npm install

# Build shared library
npm run build --workspace=shared
```

## Step 2: Backend Deployment (AWS)

### 2.1 Configure AWS Credentials

```bash
aws configure
# Enter your AWS Access Key ID
# Enter your AWS Secret Access Key
# Enter region: us-east-1 (or your preferred region)
```

### 2.2 Enable Bedrock Models

Before deploying, enable Claude models in AWS Bedrock:

1. Go to AWS Console → Bedrock → Model access
2. Request access to:
   - `Claude 3.5 Sonnet`
   - `Claude 3 Haiku`
3. Wait for approval (usually instant)

### 2.3 Build Backend

```bash
# Build backend Lambda functions
npm run build --workspace=backend

# Verify dist folder exists
ls backend/dist/
```

### 2.4 Deploy Infrastructure with CDK

```bash
# Navigate to infra directory
cd infra

# Install dependencies
npm install

# Bootstrap CDK (first time only)
cdk bootstrap

# Review infrastructure
cdk synth

# Deploy all resources
cdk deploy --all --require-approval never

# Save outputs (API endpoint, WebSocket URL, etc.)
```

**Expected Output:**
```
QazVerifyStack.ApiEndpoint = https://xxx.execute-api.us-east-1.amazonaws.com/prod/
QazVerifyStack.WebSocketEndpoint = ws://qazverify-wsserverlb-xxx.us-east-1.elb.amazonaws.com
QazVerifyStack.UploadBucketName = qazverify-uploads-123456789012
```

### 2.5 Verify Backend Deployment

Test API endpoints:

```bash
# Set API URL
export API_URL="<your-api-endpoint>"

# Test text analysis
curl -X POST ${API_URL}/analyze/text \
  -H "Content-Type: application/json" \
  -d '{"text": "Служба безопасности банка. Назовите код из СМС."}'

# Should return: {"jobId": "...", "status": "COMPLETED", "report": {...}}
```

## Step 3: Frontend Deployment (Vercel)

### 3.1 Configure Environment Variables

Create `frontend/.env.local`:

```bash
NEXT_PUBLIC_API_URL=https://xxx.execute-api.us-east-1.amazonaws.com/prod
NEXT_PUBLIC_WS_URL=ws://qazverify-wsserverlb-xxx.us-east-1.elb.amazonaws.com
```

### 3.2 Build Frontend

```bash
# Build Next.js app
npm run build --workspace=frontend

# Test locally
npm run dev --workspace=frontend
# Visit http://localhost:3000
```

### 3.3 Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy from frontend directory
cd frontend
vercel --prod

# Follow prompts:
# - Project name: qazverify
# - Framework: Next.js
# - Build command: npm run build
# - Output directory: .next
```

Add environment variables in Vercel dashboard:
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_WS_URL`

## Step 4: Testing

### 4.1 Run Test Cases

```bash
# Test with example scam messages
cd test-cases

# Example 1: Bank scam
curl -X POST ${API_URL}/analyze/text \
  -H "Content-Type: application/json" \
  -d @bank-scam-example.json

# Example 2: Link analysis
curl -X POST ${API_URL}/analyze/link \
  -H "Content-Type: application/json" \
  -d '{"url": "http://kaspi-kz.tk/verify"}'
```

### 4.2 Test Live Mode

1. Open frontend URL
2. Navigate to `/live`
3. Click microphone button
4. Speak test phrase: "Служба безопасности банка. Назовите код из СМС"
5. Verify:
   - Transcript appears in real-time
   - Risk meter increases
   - Alert notification appears

### 4.3 Verify All Input Types

Test all 5 analysis types:
1. **Text Analysis** - `/analyze` → Text tab
2. **Link Analysis** - `/analyze` → Link tab
3. **Screenshot Analysis** - `/analyze` → Screenshot tab (upload image)
4. **Document Analysis** - `/analyze` → Document tab (upload PDF)
5. **Audio Analysis** - `/analyze` → Audio tab (upload audio file)
6. **Live Mode** - `/live` (real-time speech)

## Step 5: Cost Monitoring

### 5.1 Set Up Billing Alerts

```bash
# Create billing alarm (optional but recommended)
aws cloudwatch put-metric-alarm \
  --alarm-name qazverify-billing-alert \
  --alarm-description "Alert when estimated charges exceed $100" \
  --metric-name EstimatedCharges \
  --namespace AWS/Billing \
  --statistic Maximum \
  --period 21600 \
  --evaluation-periods 1 \
  --threshold 100 \
  --comparison-operator GreaterThanThreshold
```

### 5.2 Monitor Usage

Check AWS Cost Explorer:
- Bedrock: ~$3-5 per 1000 analyses
- Textract: ~$1.50 per 1000 OCR operations
- Transcribe: ~$2.40 per 1000 minutes
- Lambda/API Gateway: Minimal (<$0.50 per 1000 requests)
- ECS Fargate: ~$0.04 per hour (~$30/month for 24/7)

**Estimated total cost:** $8-10 per 1000 analyses

With $5k credits: **~500k-625k analyses**

## Step 6: Demo Preparation

### 6.1 Prepare Demo Scenarios

1. **Scenario 1: Bank Scam Detection**
   - Show text analysis with high-risk scam message
   - Highlight evidence quotes and red flags
   - Show recommended actions

2. **Scenario 2: Link Analysis**
   - Analyze suspicious URL with typosquatting
   - Show domain analysis and risk factors

3. **Scenario 3: Live Mode**
   - Demonstrate real-time speech analysis
   - Show instant alerts for fraud triggers
   - Display risk meter animation

### 6.2 Landing Page Optimization

Ensure landing page loads fast:
- All animations work smoothly
- CTA buttons are prominent
- Mobile responsive

## Troubleshooting

### Issue: Lambda timeout

**Solution:** Increase timeout in `infra/lib/qazverify-stack.ts`:
```typescript
timeout: cdk.Duration.seconds(120)
```

### Issue: Bedrock InsufficientPermissions

**Solution:** Verify Bedrock model access is enabled in console.

### Issue: WebSocket connection failed

**Solution:** Check ECS service is running:
```bash
aws ecs list-services --cluster qazverify-cluster
aws ecs describe-services --cluster qazverify-cluster --services qazverify-ws-server
```

### Issue: CORS errors

**Solution:** Verify API Gateway CORS settings include your frontend domain.

## Cleanup (After Demo)

To avoid unnecessary costs:

```bash
# Destroy all AWS resources
cd infra
cdk destroy --all

# Remove Vercel deployment
vercel remove qazverify --yes
```

## Production Considerations (Beyond MVP)

For production deployment, consider:

1. **Security:**
   - Add authentication (AWS Cognito)
   - Use API keys for rate limiting
   - Enable AWS WAF for API Gateway

2. **Scalability:**
   - Add DynamoDB auto-scaling
   - Use CloudFront CDN for frontend
   - Implement Lambda concurrency limits

3. **Monitoring:**
   - Set up CloudWatch dashboards
   - Add X-Ray tracing
   - Implement error alerting (SNS)

4. **Data Retention:**
   - Adjust S3 lifecycle policies
   - Configure DynamoDB backups
   - Implement data encryption at rest

5. **Cost Optimization:**
   - Use Reserved Instances for ECS
   - Implement API caching
   - Optimize Lambda memory allocation

## Support & Resources

- **AWS Documentation:** https://docs.aws.amazon.com/
- **Bedrock Models:** https://docs.aws.amazon.com/bedrock/
- **Next.js Docs:** https://nextjs.org/docs
- **Vercel Deployment:** https://vercel.com/docs

## Architecture Decisions

### Why Lambda instead of EC2?
- Cost-effective for variable load
- No server management
- Auto-scaling built-in
- Pay per request

### Why ECS Fargate for WebSocket?
- WebSocket requires persistent connections
- Lambda doesn't support long-lived connections
- Fargate provides serverless container hosting
- Easy scaling based on connections

### Why Bedrock instead of self-hosted LLM?
- No infrastructure to manage
- Pay per request (cost-effective for MVP)
- Latest Claude models
- Fast deployment

## Timeline Estimate

- **Setup (30 min):** AWS account, credentials, prerequisites
- **Backend Deploy (45 min):** CDK deployment, testing
- **Frontend Deploy (30 min):** Vercel setup, configuration
- **Testing (1 hour):** All input types, Live Mode
- **Demo Prep (30 min):** Scenarios, polish

**Total: ~3 hours for complete deployment**

---

**Ready for Infomatrix!** 🚀
