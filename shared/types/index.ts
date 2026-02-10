import { z } from 'zod';

// ============================================
// ENUMS & CONSTANTS
// ============================================

export enum AnalysisType {
  TEXT = 'text',
  LINK = 'link',
  SCREENSHOT = 'screenshot',
  DOCUMENT = 'document',
  AUDIO = 'audio',
  LIVE = 'live'
}

export enum JobStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export enum ScamCategory {
  BANK_SCAM = 'bank_scam',
  COURIER_DELIVERY = 'courier_delivery',
  INVESTMENTS = 'investments',
  GOVERNMENT_IMPOSTER = 'government_imposter',
  RELATIVE_IN_TROUBLE = 'relative_in_trouble',
  ROMANCE_SCAM = 'romance_scam',
  JOB_SCAM = 'job_scam',
  MARKETPLACE_SCAM = 'marketplace_scam',
  OTHER = 'other'
}

export enum RedFlagType {
  OTP_REQUEST = 'OTP_REQUEST',
  URGENCY = 'URGENCY',
  MONEY_TRANSFER = 'MONEY_TRANSFER',
  BANK_IMPERSONATION = 'BANK_IMPERSONATION',
  GOVERNMENT_IMPERSONATION = 'GOVERNMENT_IMPERSONATION',
  SECRECY = 'SECRECY',
  REMOTE_ACCESS = 'REMOTE_ACCESS',
  INVESTMENT_PROMISE = 'INVESTMENT_PROMISE',
  LINK_SPOOFING = 'LINK_SPOOFING',
  COURIER_DELIVERY = 'COURIER_DELIVERY',
  RELATIVE_IN_TROUBLE = 'RELATIVE_IN_TROUBLE',
  JOB_OFFER = 'JOB_OFFER',
  MARKETPLACE_SCAM = 'MARKETPLACE_SCAM',
  SUSPICIOUS_GRAMMAR = 'SUSPICIOUS_GRAMMAR',
  PERSONAL_INFO_REQUEST = 'PERSONAL_INFO_REQUEST',
  OTHER = 'OTHER'
}

export enum Severity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

// ============================================
// ZOD SCHEMAS
// ============================================

export const RedFlagSchema = z.object({
  type: z.nativeEnum(RedFlagType),
  evidence: z.string(),
  severity: z.nativeEnum(Severity)
});

export const ExtractedEntitiesSchema = z.object({
  phones: z.array(z.string()).optional(),
  urls: z.array(z.string()).optional(),
  emails: z.array(z.string()).optional(),
  amounts: z.array(z.string()).optional(),
  cardLikeNumbers: z.array(z.string()).optional(),
  otpLikeCodes: z.array(z.string()).optional(),
  bankAccounts: z.array(z.string()).optional()
});

export const LinkFeaturesSchema = z.object({
  originalUrl: z.string(),
  finalUrl: z.string().optional(),
  redirectChain: z.array(z.string()).optional(),
  domain: z.string(),
  isPunycode: z.boolean().optional(),
  hasHttps: z.boolean(),
  suspiciousTLD: z.boolean().optional(),
  typosquatting: z.object({
    detected: z.boolean(),
    similarTo: z.string().optional()
  }).optional(),
  urlRiskScore: z.number().min(0).max(100)
});

export const ReportSchema = z.object({
  jobId: z.string(),
  timestamp: z.string(),
  inputType: z.nativeEnum(AnalysisType),
  scamRiskScore: z.number().min(0).max(100),
  category: z.nativeEnum(ScamCategory),
  redFlags: z.array(RedFlagSchema),
  recommendedActions: z.array(z.string()),
  safeReplyScript: z.string().optional(),
  extractedText: z.string().optional(),
  extractedEntities: ExtractedEntitiesSchema.optional(),
  linkFeatures: LinkFeaturesSchema.optional(),
  transcript: z.string().optional(),
  confidenceNote: z.string(),
  disclaimer: z.string()
});

export const JobSchema = z.object({
  jobId: z.string(),
  userId: z.string().optional(),
  type: z.nativeEnum(AnalysisType),
  status: z.nativeEnum(JobStatus),
  s3Key: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  ttl: z.number().optional()
});

// ============================================
// TYPESCRIPT TYPES (Inferred from schemas)
// ============================================

export type RedFlag = z.infer<typeof RedFlagSchema>;
export type ExtractedEntities = z.infer<typeof ExtractedEntitiesSchema>;
export type LinkFeatures = z.infer<typeof LinkFeaturesSchema>;
export type Report = z.infer<typeof ReportSchema>;
export type Job = z.infer<typeof JobSchema>;

// ============================================
// API REQUEST/RESPONSE TYPES
// ============================================

export interface AnalyzeTextRequest {
  text: string;
  language?: string;
}

export interface AnalyzeLinkRequest {
  url: string;
}

export interface AnalyzeFileRequest {
  s3Key: string;
  fileName: string;
  contentType: string;
}

export interface PresignedUploadRequest {
  fileName: string;
  contentType: string;
}

export interface PresignedUploadResponse {
  uploadUrl: string;
  s3Key: string;
  jobId: string;
}

export interface AnalysisResponse {
  jobId: string;
  status: JobStatus;
  message?: string;
}

export interface StatusResponse {
  jobId: string;
  status: JobStatus;
  report?: Report;
  error?: string;
}

// ============================================
// WEBSOCKET MESSAGE TYPES
// ============================================

export enum WSMessageType {
  // Client -> Server
  START_SESSION = 'start_session',
  AUDIO_CHUNK = 'audio_chunk',
  STOP_SESSION = 'stop_session',

  // Server -> Client
  SESSION_STARTED = 'session_started',
  TRANSCRIPT_UPDATE = 'transcript_update',
  RISK_UPDATE = 'risk_update',
  ALERT = 'alert',
  SESSION_STOPPED = 'session_stopped',
  ERROR = 'error'
}

export interface WSStartSessionMessage {
  type: WSMessageType.START_SESSION;
  sessionId?: string;
}

export interface WSAudioChunkMessage {
  type: WSMessageType.AUDIO_CHUNK;
  sessionId: string;
  audio: string; // base64 encoded
  timestamp: number;
}

export interface WSStopSessionMessage {
  type: WSMessageType.STOP_SESSION;
  sessionId: string;
  generateReport?: boolean;
}

export interface WSSessionStartedMessage {
  type: WSMessageType.SESSION_STARTED;
  sessionId: string;
}

export interface WSTranscriptUpdateMessage {
  type: WSMessageType.TRANSCRIPT_UPDATE;
  sessionId: string;
  text: string;
  isFinal: boolean;
  timestamp: number;
}

export interface WSRiskUpdateMessage {
  type: WSMessageType.RISK_UPDATE;
  sessionId: string;
  score: number;
  topFlags: Array<{ type: RedFlagType; count: number }>;
}

export interface WSAlertMessage {
  type: WSMessageType.ALERT;
  sessionId: string;
  flagType: RedFlagType;
  message: string;
  severity: Severity;
}

export interface WSSessionStoppedMessage {
  type: WSMessageType.SESSION_STOPPED;
  sessionId: string;
  reportJobId?: string;
}

export interface WSErrorMessage {
  type: WSMessageType.ERROR;
  code: string;
  message: string;
}

export type WSClientMessage = WSStartSessionMessage | WSAudioChunkMessage | WSStopSessionMessage;
export type WSServerMessage =
  | WSSessionStartedMessage
  | WSTranscriptUpdateMessage
  | WSRiskUpdateMessage
  | WSAlertMessage
  | WSSessionStoppedMessage
  | WSErrorMessage;

// ============================================
// LLM PROMPT TYPES
// ============================================

export interface LLMAnalysisInput {
  extractedText: string;
  extractedEntities?: ExtractedEntities;
  linkFeatures?: LinkFeatures;
  language?: string;
  context?: string;
}

export interface LLMAnalysisOutput {
  scamRiskScore: number;
  category: ScamCategory;
  redFlags: RedFlag[];
  recommendedActions: string[];
  safeReplyScript: string;
  confidenceNote: string;
}
