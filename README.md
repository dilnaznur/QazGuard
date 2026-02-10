# QazVerify - Anti-Fraud Detection Service

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![AWS](https://img.shields.io/badge/AWS-Bedrock%20%7C%20Lambda%20%7C%20ECS-orange.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)

> AI-powered anti-fraud detection service with real-time speech analysis. Built for **Infomatrix 2026**.

## 🎯 Overview

**QazVerify** is a comprehensive fraud detection service that analyzes suspicious content to protect users from scams. It combines rule-based detection with advanced AI (Claude 3.5 Sonnet via AWS Bedrock) to provide accurate, explainable fraud risk assessments.

### Key Features

- 📝 **Text Analysis** - Analyze messages, emails, and chat conversations
- 🔗 **Link Analysis** - Detect phishing URLs and typosquatting
- 📸 **Screenshot OCR** - Extract and analyze text from images
- 📄 **Document Analysis** - Process PDFs and scanned documents
- 🎤 **Audio Transcription** - Analyze voice messages and recordings
- 🎙️ **Live Mode** - Real-time speech-to-text with instant fraud alerts

### Why QazVerify?

- **Free for Users** - Runs on AWS credits, no cost to end users
- **Explainable AI** - Shows evidence quotes and specific red flags
- **Culturally Aware** - Supports Russian, Kazakh, and English
- **Real-Time Alerts** - Live Mode provides instant warnings during suspicious calls
- **Privacy-First** - Auto-deletes data after 24 hours, masks sensitive info

## 🏗️ Architecture

```
┌─────────────────────┐
│   Next.js Frontend  │ (Vercel)
│   - Landing Page    │
│   - Analysis UI     │
│   - Live Mode       │
└──────────┬──────────┘
           │
     ┌─────┴─────┐
     │           │
┌────▼─────┐  ┌─▼──────────┐
│ API GW + │  │ WS Server  │
│ Lambda   │  │ (ECS)      │
└────┬─────┘  └─┬──────────┘
     │          │
     ▼          ▼
┌────────────────────────┐
│   AWS Services         │
│ - Bedrock (Claude AI)  │
│ - Textract (OCR)       │
│ - Transcribe (STT)     │
│ - DynamoDB (Storage)   │
│ - S3 (Files)           │
└────────────────────────┘
```

## 📊 Detection Capabilities

### Red Flag Categories (15+)

- 🚨 **OTP Request** - Asking for SMS codes
- ⏰ **Urgency** - Artificial time pressure
- 💰 **Money Transfer** - Requesting fund transfers
- 🏦 **Bank Impersonation** - Pretending to be bank employee
- 🏛️ **Government Impersonation** - Pretending to be official
- 🤫 **Secrecy** - "Don't tell anyone"
- 🖥️ **Remote Access** - TeamViewer, AnyDesk requests
- 📈 **Investment Promises** - Unrealistic returns
- 🔗 **Link Spoofing** - Typosquatting, suspicious domains
- And more...

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- AWS Account with credits
- AWS CLI configured
- Docker (for WebSocket server)
- Vercel account

### Installation

```bash
# Clone repository
cd QazVerify

# Install dependencies
npm install

# Build all workspaces
npm run build:all
```

### Deployment

**See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment guide.**

Quick deploy:

```bash
# 1. Deploy AWS infrastructure
cd infra
cdk deploy --all

# 2. Deploy frontend to Vercel
cd ../frontend
vercel --prod
```

## 💻 Project Structure

```
QazVerify/
├── frontend/          # Next.js app (Vercel)
├── backend/          # Lambda functions
├── ws-server/        # WebSocket server (ECS)
├── shared/           # Shared types & fraud patterns
├── infra/            # AWS CDK infrastructure
└── test-cases/       # 20+ scam test scenarios
```

## 📈 Performance

- **Text analysis:** ~2-3 seconds
- **Live Mode:** Near real-time (<1s latency)
- **Cost:** ~$8-10 per 1000 analyses
- **With $5k credits:** 500k+ analyses

## 🧪 Testing

20+ scam examples in `test-cases/scam-examples.json` covering:
- Bank scams
- Investment fraud
- Government imposters
- Phishing links
- And more...

## 📄 Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design and data flow
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Step-by-step deployment guide
- **[test-cases/](./test-cases/)** - Test scenarios and expected results

## 🛡️ Security & Privacy

- Auto-deletion after 24 hours
- Data masking for sensitive info
- No authentication required (anonymous usage)
- Presigned S3 URLs for secure uploads

## 🌍 Languages

- Russian (ru) - Primary
- Kazakh (kz) - Regional
- English (en) - International

## 🏆 Built for Infomatrix 2026

Demonstrating innovation in fraud detection with:
- Real-time speech analysis
- Serverless AWS architecture
- AI-powered risk assessment
- Social impact focus

## ⚠️ Disclaimer

QazVerify provides probabilistic fraud risk assessment. It is not a definitive determination of fraud. Always verify information through official channels.

---

**Built with ❤️ for a safer digital world.**
