import { LinkFeatures, RedFlagType } from '../types';
import { KNOWN_BRANDS, SUSPICIOUS_TLDS } from '../patterns/fraud-patterns';

// ============================================
// URL EXTRACTION
// ============================================

const URL_REGEX = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi;
const SHORT_URL_DOMAINS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly'];

export function extractUrls(text: string): string[] {
  const matches = text.match(URL_REGEX) || [];
  return [...new Set(matches)]; // Remove duplicates
}

// ============================================
// URL ANALYSIS
// ============================================

export async function analyzeUrl(url: string): Promise<LinkFeatures> {
  try {
    const parsedUrl = new URL(url);
    const domain = parsedUrl.hostname.toLowerCase();

    const features: LinkFeatures = {
      originalUrl: url,
      domain,
      hasHttps: parsedUrl.protocol === 'https:',
      urlRiskScore: 0
    };

    let riskScore = 0;

    // Check for HTTPS
    if (!features.hasHttps) {
      riskScore += 20;
    }

    // Check for punycode (IDN homograph attack)
    features.isPunycode = domain.startsWith('xn--');
    if (features.isPunycode) {
      riskScore += 30;
    }

    // Check suspicious TLD
    const tld = domain.split('.').pop() || '';
    features.suspiciousTLD = SUSPICIOUS_TLDS.includes(tld);
    if (features.suspiciousTLD) {
      riskScore += 15;
    }

    // Check for typosquatting
    const typoResult = checkTyposquatting(domain);
    if (typoResult.detected) {
      features.typosquatting = typoResult;
      riskScore += 35;
    }

    // Check for suspicious patterns in URL
    const path = parsedUrl.pathname.toLowerCase();
    const suspiciousPathKeywords = ['verify', 'secure', 'login', 'account', 'update', 'confirm', 'otp', 'validation'];
    const hasSuspiciousPath = suspiciousPathKeywords.some(keyword => path.includes(keyword));
    if (hasSuspiciousPath) {
      riskScore += 15;
    }

    // Check for IP address instead of domain
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(domain)) {
      riskScore += 40;
    }

    // Check for excessive subdomains
    const subdomainCount = domain.split('.').length - 2;
    if (subdomainCount >= 2) {
      riskScore += 10 * subdomainCount;
    }

    // Check for suspicious query parameters
    const suspiciousParams = ['token', 'key', 'auth', 'session', 'id', 'user'];
    const hasLongParams = Array.from(parsedUrl.searchParams.values()).some(v => v.length > 50);
    const hasSuspiciousParams = Array.from(parsedUrl.searchParams.keys()).some(k =>
      suspiciousParams.includes(k.toLowerCase())
    );
    if (hasLongParams || hasSuspiciousParams) {
      riskScore += 10;
    }

    // Check if it's a URL shortener
    if (SHORT_URL_DOMAINS.includes(domain)) {
      riskScore += 25; // Shortened URLs hide real destination
    }

    features.urlRiskScore = Math.min(100, riskScore);
    return features;

  } catch (error) {
    // Invalid URL
    return {
      originalUrl: url,
      domain: 'invalid',
      hasHttps: false,
      urlRiskScore: 100
    };
  }
}

// ============================================
// TYPOSQUATTING DETECTION
// ============================================

interface TyposquattingResult {
  detected: boolean;
  similarTo?: string;
}

function checkTyposquatting(domain: string): TyposquattingResult {
  const allBrands = [
    ...KNOWN_BRANDS.banks,
    ...KNOWN_BRANDS.marketplaces,
    ...KNOWN_BRANDS.services,
    ...KNOWN_BRANDS.delivery
  ];

  // Remove common TLDs for comparison
  const domainBase = domain.replace(/\.(com|kz|ru|org|net|io)$/, '');

  for (const brand of allBrands) {
    // Check exact match (should be OK, but check anyway)
    if (domainBase === brand) {
      continue;
    }

    // Check for common typosquatting techniques
    const isSuspicious =
      // Character substitution (e.g., kaspi -> kasp1, kaspi -> kaspl)
      levenshteinDistance(domainBase, brand) <= 2 ||
      // Homoglyph (similar looking characters)
      containsHomoglyphs(domainBase, brand) ||
      // Added/removed characters
      domainBase.includes(brand) && domainBase.length <= brand.length + 3 ||
      // Subdomain trick (e.g., kaspi.fake.com)
      domainBase.startsWith(brand + '-') ||
      domainBase.startsWith(brand + '_') ||
      domainBase.endsWith('-' + brand) ||
      domainBase.endsWith('_' + brand);

    if (isSuspicious) {
      return {
        detected: true,
        similarTo: brand
      };
    }
  }

  return { detected: false };
}

// ============================================
// LEVENSHTEIN DISTANCE
// ============================================

function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,      // deletion
        matrix[i][j - 1] + 1,      // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return matrix[len1][len2];
}

// ============================================
// HOMOGLYPH DETECTION
// ============================================

const HOMOGLYPHS: Record<string, string[]> = {
  'a': ['а', 'ạ', 'ą'],
  'e': ['е', 'ė', 'ę'],
  'o': ['о', 'ọ', '0'],
  'p': ['р', 'ṗ'],
  'c': ['с', 'ċ'],
  'i': ['і', '1', 'l', 'ı'],
  'x': ['х', 'ẋ'],
  's': ['ѕ', '$']
};

function containsHomoglyphs(domain: string, brand: string): boolean {
  // Check if domain contains characters that look like brand characters
  let transformedDomain = domain.toLowerCase();

  for (const [latin, homoglyphs] of Object.entries(HOMOGLYPHS)) {
    for (const homoglyph of homoglyphs) {
      transformedDomain = transformedDomain.replace(new RegExp(homoglyph, 'g'), latin);
    }
  }

  return transformedDomain === brand.toLowerCase() && transformedDomain !== domain.toLowerCase();
}

// ============================================
// EXPAND SHORTENED URL (placeholder)
// ============================================

export async function expandUrl(url: string): Promise<string[]> {
  // In a real implementation, this would make HTTP HEAD requests to follow redirects
  // For MVP, we'll return just the original URL
  // In production, implement proper redirect following with safety limits

  const chain: string[] = [url];

  try {
    const parsedUrl = new URL(url);
    const domain = parsedUrl.hostname.toLowerCase();

    // Check if it's a known shortener
    if (SHORT_URL_DOMAINS.includes(domain)) {
      // In production: follow redirects here
      // For now, just mark it as suspicious in the analysis
    }
  } catch (error) {
    // Invalid URL
  }

  return chain;
}
