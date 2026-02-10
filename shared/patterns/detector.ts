import { RedFlag, RedFlagType, Severity } from '../types';
import { FRAUD_PATTERNS, FraudPattern } from './fraud-patterns';

// ============================================
// LANGUAGE DETECTION
// ============================================

export function detectLanguage(text: string): 'ru' | 'kz' | 'en' | 'unknown' {
  // Simple heuristic based on character sets
  const cyrillicCount = (text.match(/[а-яёА-ЯЁ]/g) || []).length;
  const kazakhCount = (text.match(/[әғқңөұүһіӘҒҚҢӨҰҮҺІ]/g) || []).length;
  const latinCount = (text.match(/[a-zA-Z]/g) || []).length;

  const total = cyrillicCount + latinCount + kazakhCount;
  if (total === 0) return 'unknown';

  if (kazakhCount > total * 0.02) return 'kz';
  if (cyrillicCount > latinCount) return 'ru';
  if (latinCount > cyrillicCount) return 'en';

  return 'unknown';
}

// ============================================
// PATTERN MATCHING
// ============================================

export interface DetectionMatch {
  pattern: FraudPattern;
  matches: string[];
  evidence: string[];
}

export function detectPatterns(text: string, language?: string): DetectionMatch[] {
  const detectedLang = language || detectLanguage(text);
  const results: DetectionMatch[] = [];

  for (const pattern of FRAUD_PATTERNS) {
    const matches: string[] = [];
    const evidence: string[] = [];

    // Test regex patterns
    let patternsToTest: RegExp[] = [];
    if (detectedLang === 'ru' || detectedLang === 'unknown') {
      patternsToTest = [...patternsToTest, ...pattern.patterns.ru];
    }
    if (detectedLang === 'kz' || detectedLang === 'unknown') {
      patternsToTest = [...patternsToTest, ...(pattern.patterns.kz || [])];
    }
    if (detectedLang === 'en' || detectedLang === 'unknown') {
      patternsToTest = [...patternsToTest, ...pattern.patterns.en];
    }

    for (const regex of patternsToTest) {
      const match = text.match(regex);
      if (match) {
        matches.push(match[0]);

        // Extract context around match (30 chars before and after)
        const index = text.indexOf(match[0]);
        const start = Math.max(0, index - 30);
        const end = Math.min(text.length, index + match[0].length + 30);
        let context = text.substring(start, end).trim();

        if (start > 0) context = '...' + context;
        if (end < text.length) context = context + '...';

        evidence.push(context);
      }
    }

    if (matches.length > 0) {
      results.push({
        pattern,
        matches: [...new Set(matches)], // Remove duplicates
        evidence: [...new Set(evidence)].slice(0, 3) // Max 3 evidence pieces
      });
    }
  }

  return results;
}

// ============================================
// RISK SCORING
// ============================================

export interface RiskScore {
  score: number;
  redFlags: RedFlag[];
  detectionMatches: DetectionMatch[];
}

const SEVERITY_MULTIPLIER = {
  [Severity.LOW]: 1.0,
  [Severity.MEDIUM]: 1.5,
  [Severity.HIGH]: 2.0
};

export function calculateRiskScore(text: string, language?: string): RiskScore {
  const matches = detectPatterns(text, language);

  if (matches.length === 0) {
    return {
      score: 0,
      redFlags: [],
      detectionMatches: []
    };
  }

  // Calculate base score
  let baseScore = 0;
  const flagCounts: Map<RedFlagType, number> = new Map();

  for (const match of matches) {
    const count = flagCounts.get(match.pattern.type) || 0;
    flagCounts.set(match.pattern.type, count + match.matches.length);

    const multiplier = SEVERITY_MULTIPLIER[match.pattern.severity];
    baseScore += match.pattern.weight * multiplier;
  }

  // Apply boosts
  const highSeverityFlags = matches.filter(m => m.pattern.severity === Severity.HIGH);
  if (highSeverityFlags.length >= 2) {
    baseScore *= 1.3; // Multiple high severity flags boost
  }

  // Apply category-specific boosts
  const hasOTPAndUrgency = flagCounts.has(RedFlagType.OTP_REQUEST) && flagCounts.has(RedFlagType.URGENCY);
  const hasMoneyAndBank = flagCounts.has(RedFlagType.MONEY_TRANSFER) &&
                          (flagCounts.has(RedFlagType.BANK_IMPERSONATION) ||
                           flagCounts.has(RedFlagType.GOVERNMENT_IMPERSONATION));

  if (hasOTPAndUrgency || hasMoneyAndBank) {
    baseScore *= 1.25; // Dangerous combination
  }

  // Clamp to 0-100
  const finalScore = Math.min(100, Math.max(0, baseScore));

  // Build red flags array
  const redFlags: RedFlag[] = matches.map(match => ({
    type: match.pattern.type,
    evidence: match.evidence[0] || match.matches[0], // Use first evidence or first match
    severity: match.pattern.severity
  }));

  return {
    score: Math.round(finalScore),
    redFlags,
    detectionMatches: matches
  };
}

// ============================================
// RECOMMENDED ACTIONS GENERATOR
// ============================================

export function generateRecommendedActions(redFlags: RedFlag[], detectionMatches: DetectionMatch[]): string[] {
  const actions = new Set<string>();

  // Priority actions based on detected patterns
  const flagTypes = new Set(redFlags.map(f => f.type));

  // Critical actions (always add if present)
  if (flagTypes.has(RedFlagType.OTP_REQUEST) ||
      flagTypes.has(RedFlagType.MONEY_TRANSFER) ||
      flagTypes.has(RedFlagType.REMOTE_ACCESS)) {
    actions.add('🛑 НЕМЕДЛЕННО прекратите диалог');
  }

  if (flagTypes.has(RedFlagType.BANK_IMPERSONATION)) {
    actions.add('📞 Позвоните в банк по номеру с обратной стороны карты');
  }

  if (flagTypes.has(RedFlagType.GOVERNMENT_IMPERSONATION)) {
    actions.add('🏛 Обратитесь в отделение полиции самостоятельно');
  }

  if (flagTypes.has(RedFlagType.RELATIVE_IN_TROUBLE)) {
    actions.add('👨‍👩‍👧 Свяжитесь с родственником напрямую');
  }

  if (flagTypes.has(RedFlagType.LINK_SPOOFING)) {
    actions.add('🔗 Не переходите по ссылкам из сообщения');
  }

  // Pattern-specific advice
  for (const match of detectionMatches) {
    match.pattern.actionAdvice.forEach(advice => actions.add(advice));
  }

  // General advice based on risk level
  const highSeverityCount = redFlags.filter(f => f.severity === Severity.HIGH).length;

  if (highSeverityCount >= 2) {
    actions.add('⚠️ Это признаки активного мошенничества');
    actions.add('📱 Сообщите о мошенниках: 102 (полиция) или на Telegram @stopscam102');
  }

  if (flagTypes.has(RedFlagType.SECRECY)) {
    actions.add('💬 Обсудите ситуацию с близкими или друзьями');
  }

  // Always add these
  actions.add('📖 Сохраните все доказательства (скриншоты, записи)');
  actions.add('🔐 Не сообщайте никому коды, пароли и данные карт');

  return Array.from(actions).slice(0, 7); // Max 7 actions
}

// ============================================
// SAFE REPLY GENERATOR
// ============================================

export function generateSafeReply(redFlags: RedFlag[], language: string = 'ru'): string {
  const flagTypes = new Set(redFlags.map(f => f.type));

  const replies = {
    ru: {
      bank: 'Я перезвоню в банк по номеру на карте. Спасибо за информацию.',
      government: 'Я обращусь в отделение лично. Спасибо.',
      general: 'Спасибо, я проверю информацию самостоятельно.',
      relative: 'Я свяжусь с родственником напрямую. Спасибо за звонок.'
    },
    en: {
      bank: 'I will call the bank using the number on my card. Thank you.',
      government: 'I will visit the office in person. Thank you.',
      general: 'Thank you, I will verify this information myself.',
      relative: 'I will contact my relative directly. Thank you for calling.'
    }
  };

  const langReplies = language === 'en' ? replies.en : replies.ru;

  if (flagTypes.has(RedFlagType.BANK_IMPERSONATION)) {
    return langReplies.bank;
  }

  if (flagTypes.has(RedFlagType.GOVERNMENT_IMPERSONATION)) {
    return langReplies.government;
  }

  if (flagTypes.has(RedFlagType.RELATIVE_IN_TROUBLE)) {
    return langReplies.relative;
  }

  return langReplies.general;
}

// ============================================
// INCREMENTAL SCORING (for Live Mode)
// ============================================

export class IncrementalScorer {
  private fullText: string = '';
  private lastScore: number = 0;
  private detectedFlags: Map<RedFlagType, number> = new Map();
  private alertedFlags: Set<RedFlagType> = new Set();

  appendText(newText: string): void {
    this.fullText += ' ' + newText;
  }

  updateScore(): RiskScore {
    const result = calculateRiskScore(this.fullText);
    this.lastScore = result.score;

    // Update flag counts
    for (const flag of result.redFlags) {
      const count = this.detectedFlags.get(flag.type) || 0;
      this.detectedFlags.set(flag.type, count + 1);
    }

    return result;
  }

  getNewAlerts(): RedFlag[] {
    const result = calculateRiskScore(this.fullText);
    const newAlerts: RedFlag[] = [];

    for (const flag of result.redFlags) {
      if (flag.severity === Severity.HIGH && !this.alertedFlags.has(flag.type)) {
        newAlerts.push(flag);
        this.alertedFlags.add(flag.type);
      }
    }

    return newAlerts;
  }

  getTopFlags(): Array<{ type: RedFlagType; count: number }> {
    return Array.from(this.detectedFlags.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }

  reset(): void {
    this.fullText = '';
    this.lastScore = 0;
    this.detectedFlags.clear();
    this.alertedFlags.clear();
  }
}
