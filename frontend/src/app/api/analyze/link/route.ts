import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeUrl,
  extractUrls,
  Report,
  AnalysisType,
  ScamCategory,
  RedFlagType,
  Severity
} from '@qazverify/shared';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'Invalid or missing URL' },
        { status: 400 }
      );
    }

    // Analyze URL
    const linkFeatures = await analyzeUrl(url);

    // Generate red flags based on URL analysis
    const redFlags = [];

    if (linkFeatures.urlRiskScore > 70) {
      redFlags.push({
        type: RedFlagType.LINK_SPOOFING,
        evidence: linkFeatures.domain,
        severity: Severity.HIGH
      });
    } else if (linkFeatures.urlRiskScore > 40) {
      redFlags.push({
        type: RedFlagType.LINK_SPOOFING,
        evidence: linkFeatures.domain,
        severity: Severity.MEDIUM
      });
    }

    if (!linkFeatures.hasHttps) {
      redFlags.push({
        type: RedFlagType.OTHER,
        evidence: 'No HTTPS encryption',
        severity: Severity.MEDIUM
      });
    }

    if (linkFeatures.isPunycode) {
      redFlags.push({
        type: RedFlagType.LINK_SPOOFING,
        evidence: 'Punycode domain (possible homograph attack)',
        severity: Severity.HIGH
      });
    }

    if (linkFeatures.typosquatting?.detected) {
      redFlags.push({
        type: RedFlagType.LINK_SPOOFING,
        evidence: `Similar to: ${linkFeatures.typosquatting.similarTo}`,
        severity: Severity.HIGH
      });
    }

    if (linkFeatures.suspiciousTLD) {
      redFlags.push({
        type: RedFlagType.OTHER,
        evidence: 'Suspicious top-level domain',
        severity: Severity.MEDIUM
      });
    }

    // Generate recommended actions
    const recommendedActions = [];

    if (linkFeatures.urlRiskScore > 60) {
      recommendedActions.push('🚫 НЕ переходите по этой ссылке');
      recommendedActions.push('⚠️ Высокий риск фишинга или мошенничества');
    } else if (linkFeatures.urlRiskScore > 30) {
      recommendedActions.push('⚠️ Будьте осторожны с этой ссылкой');
      recommendedActions.push('🔍 Проверьте домен перед переходом');
    }

    if (!linkFeatures.hasHttps) {
      recommendedActions.push('🔒 Ссылка не защищена (нет HTTPS)');
    }

    if (linkFeatures.typosquatting?.detected) {
      recommendedActions.push(`⚠️ Похоже на подделку: ${linkFeatures.typosquatting.similarTo}`);
      recommendedActions.push('📞 Свяжитесь с компанией напрямую через официальный сайт');
    }

    recommendedActions.push('🌐 Зайдите на сайт самостоятельно через поисковик');
    recommendedActions.push('❌ Не вводите личные данные или пароли');

    const report: Report = {
      jobId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      inputType: AnalysisType.LINK,
      scamRiskScore: linkFeatures.urlRiskScore,
      category: linkFeatures.urlRiskScore > 60 ? ScamCategory.OTHER : ScamCategory.OTHER,
      redFlags,
      recommendedActions: recommendedActions.slice(0, 7),
      safeReplyScript: 'Я проверю этот сайт самостоятельно через официальные источники.',
      linkFeatures,
      confidenceNote: `URL проанализирован. Факторы риска: ${redFlags.length}`,
      disclaimer: 'Это автоматический анализ URL. Всегда проверяйте ссылки перед переходом.'
    };

    return NextResponse.json({
      jobId: report.jobId,
      status: 'COMPLETED',
      report
    });

  } catch (error) {
    console.error('Error in link analysis:', error);
    return NextResponse.json(
      {
        error: 'Analysis failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
