import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import {
  calculateRiskScore,
  detectLanguage,
  extractEntities,
  generateRecommendedActions,
  generateSafeReply,
  ScamCategory,
  RedFlagType,
  Severity,
  Report,
  AnalysisType
} from '@qazverify/shared';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || ''
});

const FRAUD_DETECTION_PROMPT = `Вы - эксперт по детекции мошенничества. Анализируйте текст и верните ТОЛЬКО валидный JSON.

КАТЕГОРИИ МОШЕННИЧЕСТВА:
- bank_scam: Мошенничество от имени банка
- courier_delivery: Поддельные уведомления о доставке
- investments: Инвестиционное мошенничество
- government_imposter: Представление госорганом
- relative_in_trouble: Родственник в беде
- romance_scam: Романтическое мошенничество
- job_scam: Мошенничество с работой
- marketplace_scam: Мошенничество на маркетплейсах
- other: Другое

ТИПЫ RED FLAGS:
OTP_REQUEST, URGENCY, MONEY_TRANSFER, BANK_IMPERSONATION, GOVERNMENT_IMPERSONATION,
SECRECY, REMOTE_ACCESS, INVESTMENT_PROMISE, LINK_SPOOFING, COURIER_DELIVERY,
RELATIVE_IN_TROUBLE, JOB_OFFER, MARKETPLACE_SCAM, SUSPICIOUS_GRAMMAR,
PERSONAL_INFO_REQUEST, OTHER

Верните JSON:
{
  "scamRiskScore": <0-100>,
  "category": "<категория>",
  "redFlags": [{"type": "<тип>", "evidence": "<цитата>", "severity": "low|medium|high"}],
  "recommendedActions": ["действие1", "действие2"],
  "safeReplyScript": "<безопасный ответ>",
  "confidenceNote": "<объяснение>"
}`;

export async function POST(req: NextRequest) {
  try {
    const { text, language } = await req.json();

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Invalid or missing text field' },
        { status: 400 }
      );
    }

    // Detect language
    const detectedLang = language || detectLanguage(text);

    // Rule-based detection (fast, free)
    const ruleResult = calculateRiskScore(text, detectedLang);

    // Extract entities
    const entities = extractEntities(text);

    let llmScore = ruleResult.score;
    let llmRedFlags = ruleResult.redFlags;
    let llmCategory = inferCategory(ruleResult.redFlags);
    let llmActions = generateRecommendedActions(ruleResult.redFlags, ruleResult.detectionMatches);
    let llmReply = generateSafeReply(ruleResult.redFlags, detectedLang);
    let confidenceNote = `Анализ на основе ${ruleResult.redFlags.length} обнаруженных индикаторов.`;

    // Try LLM analysis if API key is available
    if (process.env.GROQ_API_KEY) {
      try {
        const completion = await groq.chat.completions.create({
          messages: [
            {
              role: 'system',
              content: FRAUD_DETECTION_PROMPT
            },
            {
              role: 'user',
              content: `Проанализируйте текст на признаки мошенничества:\n\n${text}\n\nЯзык: ${detectedLang}`
            }
          ],
          model: 'llama-3.1-70b-versatile',
          temperature: 0.3,
          max_tokens: 2048,
          response_format: { type: 'json_object' }
        });

        const llmResponse = completion.choices[0]?.message?.content;
        if (llmResponse) {
          const llmResult = JSON.parse(llmResponse);

          // Combine rule-based + LLM (60% LLM, 40% rules)
          llmScore = Math.round(ruleResult.score * 0.4 + llmResult.scamRiskScore * 0.6);
          llmCategory = llmResult.category;
          llmRedFlags = [...ruleResult.redFlags, ...llmResult.redFlags].slice(0, 10);
          llmActions = llmResult.recommendedActions;
          llmReply = llmResult.safeReplyScript;
          confidenceNote = llmResult.confidenceNote;
        }
      } catch (llmError) {
        console.error('LLM analysis failed, using rule-based only:', llmError);
      }
    }

    // Generate disclaimer
    const disclaimer = generateDisclaimer(detectedLang);

    // Build report
    const report: Report = {
      jobId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      inputType: AnalysisType.TEXT,
      scamRiskScore: llmScore,
      category: llmCategory,
      redFlags: deduplicateRedFlags(llmRedFlags),
      recommendedActions: llmActions,
      safeReplyScript: llmReply,
      extractedText: text,
      extractedEntities: entities,
      confidenceNote,
      disclaimer
    };

    return NextResponse.json({
      jobId: report.jobId,
      status: 'COMPLETED',
      report
    });

  } catch (error) {
    console.error('Error in text analysis:', error);
    return NextResponse.json(
      {
        error: 'Analysis failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

function inferCategory(redFlags: any[]): ScamCategory {
  const flagTypes = new Set(redFlags.map(f => f.type));

  if (flagTypes.has(RedFlagType.BANK_IMPERSONATION) || flagTypes.has(RedFlagType.OTP_REQUEST)) {
    return ScamCategory.BANK_SCAM;
  }
  if (flagTypes.has(RedFlagType.GOVERNMENT_IMPERSONATION)) {
    return ScamCategory.GOVERNMENT_IMPOSTER;
  }
  if (flagTypes.has(RedFlagType.COURIER_DELIVERY)) {
    return ScamCategory.COURIER_DELIVERY;
  }
  if (flagTypes.has(RedFlagType.INVESTMENT_PROMISE)) {
    return ScamCategory.INVESTMENTS;
  }
  if (flagTypes.has(RedFlagType.RELATIVE_IN_TROUBLE)) {
    return ScamCategory.RELATIVE_IN_TROUBLE;
  }
  if (flagTypes.has(RedFlagType.JOB_OFFER)) {
    return ScamCategory.JOB_SCAM;
  }
  if (flagTypes.has(RedFlagType.MARKETPLACE_SCAM)) {
    return ScamCategory.MARKETPLACE_SCAM;
  }

  return ScamCategory.OTHER;
}

function deduplicateRedFlags(flags: any[]) {
  const seen = new Set();
  return flags.filter(flag => {
    if (seen.has(flag.type)) return false;
    seen.add(flag.type);
    return true;
  });
}

function generateDisclaimer(language: string): string {
  if (language === 'en') {
    return 'This is a probabilistic fraud risk assessment. It is not a definitive determination. Always verify through official channels.';
  }

  if (language === 'kz') {
    return 'Бұл ықтималдық алаяқтық тәуекелінің бағасы. Бұл нақты анықтама емес. Ақпаратты әрқашан ресми арналар арқылы тексеріңіз.';
  }

  return 'Это вероятностная оценка риска мошенничества. Это не является окончательным определением. Всегда проверяйте информацию через официальные каналы.';
}
