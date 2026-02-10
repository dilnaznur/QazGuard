# QazVerify API Documentation

## Base URL

```
Production: https://xxx.execute-api.us-east-1.amazonaws.com/prod
Local: http://localhost:3001/api
```

## Authentication

No authentication required for MVP. All endpoints are public.

## Endpoints

### 1. Analyze Text

Analyze text content for fraud indicators.

**Endpoint:** `POST /analyze/text`

**Request Body:**
```json
{
  "text": "string (required)",
  "language": "string (optional: 'ru' | 'kz' | 'en')"
}
```

**Response:**
```json
{
  "jobId": "uuid",
  "status": "COMPLETED",
  "report": {
    "jobId": "uuid",
    "timestamp": "ISO8601",
    "inputType": "text",
    "scamRiskScore": 85,
    "category": "bank_scam",
    "redFlags": [
      {
        "type": "OTP_REQUEST",
        "evidence": "...назовите код из СМС...",
        "severity": "high"
      }
    ],
    "recommendedActions": ["string"],
    "safeReplyScript": "string",
    "confidenceNote": "string",
    "disclaimer": "string"
  }
}
```

### 2. Analyze Link

Analyze URL for phishing indicators.

**Endpoint:** `POST /analyze/link`

**Request Body:**
```json
{
  "url": "string (required)"
}
```

**Response:**
```json
{
  "jobId": "uuid",
  "status": "COMPLETED",
  "report": {
    // ... same as text analysis
    "linkFeatures": {
      "originalUrl": "string",
      "domain": "string",
      "hasHttps": boolean,
      "isPunycode": boolean,
      "suspiciousTLD": boolean,
      "typosquatting": {
        "detected": boolean,
        "similarTo": "string"
      },
      "urlRiskScore": 75
    }
  }
}
```

### 3. Get Presigned Upload URL

Get presigned S3 URL for file upload.

**Endpoint:** `POST /upload/presigned`

**Request Body:**
```json
{
  "fileName": "string (required)",
  "contentType": "string (required)"
}
```

**Response:**
```json
{
  "jobId": "uuid",
  "uploadUrl": "presigned S3 URL",
  "s3Key": "uploads/xxx/filename"
}
```

**Usage:**
1. Call this endpoint to get presigned URL
2. Upload file directly to S3 using PUT request
3. Call appropriate analysis endpoint with jobId/s3Key

### 4. Get Analysis Status

Get job status and report when ready.

**Endpoint:** `GET /analyze/status/:jobId`

**Response:**
```json
{
  "jobId": "uuid",
  "status": "PENDING | PROCESSING | COMPLETED | FAILED",
  "report": {
    // ... full report if status is COMPLETED
  },
  "error": "string (if status is FAILED)"
}
```

### 5. Analyze Screenshot (via presigned upload)

1. Get presigned URL: `POST /upload/presigned`
2. Upload image to S3
3. Trigger analysis: `POST /analyze/screenshot`

**Request Body:**
```json
{
  "s3Key": "string (from presigned response)",
  "fileName": "string",
  "contentType": "image/png | image/jpeg"
}
```

### 6. Analyze Document (via presigned upload)

Same flow as screenshot, but for documents.

**Request Body:**
```json
{
  "s3Key": "string",
  "fileName": "string",
  "contentType": "application/pdf | application/vnd.openxmlformats-officedocument.wordprocessingml.document"
}
```

### 7. Analyze Audio (via presigned upload)

Same flow as screenshot, but for audio files.

**Request Body:**
```json
{
  "s3Key": "string",
  "fileName": "string",
  "contentType": "audio/mpeg | audio/wav | audio/m4a"
}
```

## WebSocket API (Live Mode)

### Connection

```
ws://xxx.us-east-1.elb.amazonaws.com
```

### Client → Server Messages

**Start Session:**
```json
{
  "type": "start_session",
  "sessionId": "uuid (optional)"
}
```

**Audio Chunk:**
```json
{
  "type": "audio_chunk",
  "sessionId": "uuid",
  "audio": "base64 encoded audio data",
  "timestamp": 1234567890
}
```

**Stop Session:**
```json
{
  "type": "stop_session",
  "sessionId": "uuid",
  "generateReport": boolean
}
```

### Server → Client Messages

**Session Started:**
```json
{
  "type": "session_started",
  "sessionId": "uuid"
}
```

**Transcript Update:**
```json
{
  "type": "transcript_update",
  "sessionId": "uuid",
  "text": "string",
  "isFinal": boolean,
  "timestamp": 1234567890
}
```

**Risk Update:**
```json
{
  "type": "risk_update",
  "sessionId": "uuid",
  "score": 75,
  "topFlags": [
    { "type": "OTP_REQUEST", "count": 2 }
  ]
}
```

**Alert:**
```json
{
  "type": "alert",
  "sessionId": "uuid",
  "flagType": "OTP_REQUEST",
  "message": "⚠️ Запрос СМС-кода обнаружен!",
  "severity": "high"
}
```

**Session Stopped:**
```json
{
  "type": "session_stopped",
  "sessionId": "uuid",
  "reportJobId": "uuid (optional)"
}
```

**Error:**
```json
{
  "type": "error",
  "code": "string",
  "message": "string"
}
```

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| MISSING_FIELD | 400 | Required field missing |
| INVALID_INPUT | 400 | Invalid input format |
| FILE_TOO_LARGE | 413 | File exceeds size limit |
| UNSUPPORTED_TYPE | 415 | Unsupported content type |
| ANALYSIS_FAILED | 500 | Analysis engine error |
| INTERNAL_ERROR | 500 | Server error |

## Rate Limits

No rate limits in MVP. Consider adding in production:
- 100 requests per minute per IP
- 1000 requests per day per IP

## CORS

All origins allowed in MVP (`*`).

## Data Retention

- Files: 24 hours (auto-deleted)
- Reports: 7 days (auto-deleted)
- Jobs: 7 days (auto-deleted)

## Best Practices

1. **Always check status** - Some analyses take time
2. **Handle timeouts** - Set reasonable timeout values
3. **Validate input** - Sanitize user input before sending
4. **Handle errors** - Implement proper error handling
5. **Use presigned URLs** - For file uploads, always use presigned flow

## Example Flows

### Text Analysis Flow

```bash
curl -X POST https://api.qazverify.com/analyze/text \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Служба безопасности банка. Назовите код из СМС."
  }'
```

### Screenshot Analysis Flow

```bash
# 1. Get presigned URL
RESPONSE=$(curl -X POST https://api.qazverify.com/upload/presigned \
  -H "Content-Type: application/json" \
  -d '{"fileName": "screenshot.png", "contentType": "image/png"}')

UPLOAD_URL=$(echo $RESPONSE | jq -r '.uploadUrl')
S3_KEY=$(echo $RESPONSE | jq -r '.s3Key')
JOB_ID=$(echo $RESPONSE | jq -r '.jobId')

# 2. Upload file
curl -X PUT $UPLOAD_URL \
  --upload-file screenshot.png \
  -H "Content-Type: image/png"

# 3. Trigger analysis
curl -X POST https://api.qazverify.com/analyze/screenshot \
  -H "Content-Type: application/json" \
  -d "{\"s3Key\": \"$S3_KEY\", \"fileName\": \"screenshot.png\", \"contentType\": \"image/png\"}"

# 4. Check status
curl https://api.qazverify.com/analyze/status/$JOB_ID
```

### Live Mode Flow

```javascript
const ws = new WebSocket('ws://xxx.us-east-1.elb.amazonaws.com');

// Start session
ws.send(JSON.stringify({
  type: 'start_session'
}));

// Send audio chunks
mediaRecorder.ondataavailable = (event) => {
  const reader = new FileReader();
  reader.onloadend = () => {
    const base64 = reader.result.split(',')[1];
    ws.send(JSON.stringify({
      type: 'audio_chunk',
      sessionId: currentSessionId,
      audio: base64,
      timestamp: Date.now()
    }));
  };
  reader.readAsDataURL(event.data);
};

// Receive updates
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  switch (message.type) {
    case 'transcript_update':
      updateTranscript(message.text, message.isFinal);
      break;
    case 'risk_update':
      updateRiskMeter(message.score);
      break;
    case 'alert':
      showAlert(message.message, message.severity);
      break;
  }
};
```
