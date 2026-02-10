import {
  Report,
  AnalysisType,
  ExtractedEntities,
  LinkFeatures,
  ScamCategory,
  RedFlag
} from '@qazverify/shared';
import {
  calculateRiskScore,
  generateRecommendedActions,
  generateSafeReply,
  detectLanguage
} from '@qazverify/shared';
import { extractEntities } from '@qazverify/shared';
import { analyzeLinkFeatures } from './link-service';
import { callBedrockLLM } from './bedrock';

interface AnalyzeContentInput {
  jobId: string;
  inputType: AnalysisType;
  extractedText: string;
  language?: string;
  extractedEntities?: ExtractedEntities;
  linkFeatures?: LinkFeatures;
  transcript?: string;
}

export async function analyzeContent(input: AnalyzeContentInput): Promise<Report> {
  const {
    jobId,
    inputType,
    extractedText,
    language,
    extractedEntities,
    linkFeatures,
    transcript
  } = input;

  // Detect language if not provided
  const detectedLang = language || detectLanguage(extractedText);

  // Rule-based detection
  const ruleBasedResult = calculateRiskScore(extractedText, detectedLang);

  // Extract entities if not provided
  const entities = extractedEntities || extractEntities(extractedText);

  // LLM analysis (with fallback)
  let llmResult;
  try {
    llmResult = await callBedrockLLM({
      extractedText,
      extractedEntities: entities,
      linkFeatures,
      language: detectedLang
    });
  } catch (error) {
    console.error('LLM analysis failed, using rule-based only:', error);
    llmResult = null;
  }

  // Combine results
  const combinedScore = llmResult
    ? Math.round((ruleBasedResult.score * 0.4) + (llmResult.scamRiskScore * 0.6))
    : ruleBasedResult.score;

  const combinedRedFlags: RedFlag[] = llmResult
    ? [...ruleBasedResult.redFlags, ...llmResult.redFlags].slice(0, 10)
    : ruleBasedResult.redFlags;

  // Deduplicate red flags by type
  const uniqueRedFlags = Array.from(
    new Map(combinedRedFlags.map(flag => [flag.type, flag])).values()
  );

  const category = llmResult?.category || inferCategory(uniqueRedFlags);

  const recommendedActions = llmResult?.recommendedActions ||
    generateRecommendedActions(uniqueRedFlags, ruleBasedResult.detectionMatches);

  const safeReplyScript = llmResult?.safeReplyScript ||
    generateSafeReply(uniqueRedFlags, detectedLang);

  const confidenceNote = llmResult?.confidenceNote ||
    `Анализ основан на ${uniqueRedFlags.length} обнаруженных индикаторах мошенничества.`;

  const disclaimer = generateDisclaimer(detectedLang);

  // Build report
  const report: Report = {
    jobId,
    timestamp: new Date().toISOString(),
    inputType,
    scamRiskScore: combinedScore,
    category,
    redFlags: uniqueRedFlags,
    recommendedActions,
    safeReplyScript,
    extractedText,
    extractedEntities: entities,
    linkFeatures,
    transcript,
    confidenceNote,
    disclaimer
  };

  return report;
}

function inferCategory(redFlags: RedFlag[]): ScamCategory {
  const flagTypes = new Set(redFlags.map(f => f.type));

  // Category inference logic based on flag combinations
  if (flagTypes.has('BANK_IMPERSONATION') || flagTypes.has('OTP_REQUEST')) {
    return ScamCategory.BANK_SCAM;
  }

  if (flagTypes.has('GOVERNMENT_IMPERSONATION')) {
    return ScamCategory.GOVERNMENT_IMPOSTER;
  }

  if (flagTypes.has('COURIER_DELIVERY')) {
    return ScamCategory.COURIER_DELIVERY;
  }

  if (flagTypes.has('INVESTMENT_PROMISE')) {
    return ScamCategory.INVESTMENTS;
  }

  if (flagTypes.has('RELATIVE_IN_TROUBLE')) {
    return ScamCategory.RELATIVE_IN_TROUBLE;
  }

  if (flagTypes.has('JOB_OFFER')) {
    return ScamCategory.JOB_SCAM;
  }

  if (flagTypes.has('MARKETPLACE_SCAM')) {
    return ScamCategory.MARKETPLACE_SCAM;
  }

  return ScamCategory.OTHER;
}

function generateDisclaimer(language: string): string {
  if (language === 'en') {
    return 'This is a probabilistic fraud risk assessment based on content analysis. It is not a definitive determination of fraud. Always verify information through official channels.';
  }

  if (language === 'kz') {
    return 'Бұл мазмұнды талдауға негізделген алаяқтық тәуекелінің ықтималдық бағасы. Бұл алаяқтықтың нақты анықтамасы емес. Ақпаратты әрқашан ресми арналар арқылы тексеріңіз.';
  }

  // Default: Russian
  return 'Это вероятностная оценка риска мошенничества на основе анализа контента. Это не является окончательным определением мошенничества. Всегда проверяйте информацию через официальные каналы.';
}
