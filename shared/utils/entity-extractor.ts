import { ExtractedEntities } from '../types';

// ============================================
// REGEX PATTERNS
// ============================================

// Phone numbers (Kazakhstan, Russia, international)
const PHONE_REGEX = /(\+?7|8)[\s\-]?\(?[0-9]{3}\)?[\s\-]?[0-9]{3}[\s\-]?[0-9]{2}[\s\-]?[0-9]{2}|\+[0-9]{1,3}[\s\-]?[0-9]{6,14}/g;

// Email addresses
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Bank card numbers (simplified - matches 4 groups of 4 digits)
const CARD_REGEX = /\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b/g;

// Money amounts (Tenge, Rubles, Dollars, Euros)
const AMOUNT_REGEX = /(\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{2})?)\s?(?:тг|₸|тенге|руб|₽|рубл|\$|USD|€|EUR|долларов)/gi;

// OTP-like codes (4-6 digits)
const OTP_REGEX = /\b\d{4,6}\b/g;

// Bank account numbers (20 digits for Kazakhstan/Russia)
const BANK_ACCOUNT_REGEX = /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b|\b\d{20}\b/g;

// ============================================
// ENTITY EXTRACTION
// ============================================

export function extractEntities(text: string): ExtractedEntities {
  const entities: ExtractedEntities = {};

  // Extract phones
  const phones = extractPhones(text);
  if (phones.length > 0) {
    entities.phones = phones;
  }

  // Extract emails
  const emails = extractEmails(text);
  if (emails.length > 0) {
    entities.emails = emails;
  }

  // Extract amounts
  const amounts = extractAmounts(text);
  if (amounts.length > 0) {
    entities.amounts = amounts;
  }

  // Extract card-like numbers
  const cardLike = extractCardLikeNumbers(text);
  if (cardLike.length > 0) {
    entities.cardLikeNumbers = cardLike;
  }

  // Extract OTP-like codes
  const otpCodes = extractOTPCodes(text);
  if (otpCodes.length > 0) {
    entities.otpLikeCodes = otpCodes;
  }

  // Extract bank accounts
  const bankAccounts = extractBankAccounts(text);
  if (bankAccounts.length > 0) {
    entities.bankAccounts = bankAccounts;
  }

  return entities;
}

// ============================================
// PHONE EXTRACTION
// ============================================

function extractPhones(text: string): string[] {
  const matches = text.match(PHONE_REGEX) || [];
  return [...new Set(matches.map(normalizePhone))].filter(p => p.length >= 10);
}

function normalizePhone(phone: string): string {
  // Remove all non-digit characters except +
  let normalized = phone.replace(/[^\d+]/g, '');

  // Convert 8 to +7 for Kazakhstan/Russia
  if (normalized.startsWith('8') && normalized.length === 11) {
    normalized = '+7' + normalized.substring(1);
  }

  return normalized;
}

// ============================================
// EMAIL EXTRACTION
// ============================================

function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_REGEX) || [];
  return [...new Set(matches.map(e => e.toLowerCase()))];
}

// ============================================
// AMOUNT EXTRACTION
// ============================================

function extractAmounts(text: string): string[] {
  const matches = text.match(AMOUNT_REGEX) || [];
  return [...new Set(matches)];
}

// ============================================
// CARD NUMBER EXTRACTION
// ============================================

function extractCardLikeNumbers(text: string): string[] {
  const matches = text.match(CARD_REGEX) || [];
  const validCards: string[] = [];

  for (const match of matches) {
    const digits = match.replace(/\D/g, '');

    // Basic validation: must be 16 digits and pass Luhn check
    if (digits.length === 16 && luhnCheck(digits)) {
      // Mask the card number (show first 6 and last 4)
      const masked = digits.substring(0, 6) + '****' + digits.substring(12);
      validCards.push(masked);
    }
  }

  return [...new Set(validCards)];
}

// ============================================
// OTP CODE EXTRACTION
// ============================================

function extractOTPCodes(text: string): string[] {
  const matches = text.match(OTP_REGEX) || [];

  // Filter to avoid false positives (years, common numbers, etc.)
  const codes = matches.filter(code => {
    const num = parseInt(code, 10);
    // Exclude years, common round numbers, etc.
    if (num >= 1900 && num <= 2100) return false;
    if (num % 1000 === 0) return false; // 1000, 2000, etc.
    return true;
  });

  return [...new Set(codes)];
}

// ============================================
// BANK ACCOUNT EXTRACTION
// ============================================

function extractBankAccounts(text: string): string[] {
  const matches = text.match(BANK_ACCOUNT_REGEX) || [];
  return [...new Set(matches)];
}

// ============================================
// LUHN ALGORITHM (for card validation)
// ============================================

function luhnCheck(cardNumber: string): boolean {
  let sum = 0;
  let isEven = false;

  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cardNumber.charAt(i), 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

// ============================================
// DATA MASKING (for privacy)
// ============================================

export function maskSensitiveData(text: string): string {
  let masked = text;

  // Mask card numbers
  masked = masked.replace(CARD_REGEX, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length === 16) {
      return '****-****-****-' + digits.substring(12);
    }
    return '****';
  });

  // Mask OTP codes (4-6 digits surrounded by spaces or punctuation)
  masked = masked.replace(/\b(\d{4,6})\b/g, (match) => {
    const num = parseInt(match, 10);
    // Don't mask years
    if (num >= 1900 && num <= 2100) return match;
    return '****';
  });

  return masked;
}

// ============================================
// ENTITY SUMMARY
// ============================================

export function summarizeEntities(entities: ExtractedEntities): string {
  const parts: string[] = [];

  if (entities.phones && entities.phones.length > 0) {
    parts.push(`${entities.phones.length} телефон(ов)`);
  }

  if (entities.emails && entities.emails.length > 0) {
    parts.push(`${entities.emails.length} email(ов)`);
  }

  if (entities.urls && entities.urls.length > 0) {
    parts.push(`${entities.urls.length} ссылок`);
  }

  if (entities.amounts && entities.amounts.length > 0) {
    parts.push(`${entities.amounts.length} денежных сумм`);
  }

  if (entities.cardLikeNumbers && entities.cardLikeNumbers.length > 0) {
    parts.push(`${entities.cardLikeNumbers.length} номеров карт`);
  }

  if (entities.otpLikeCodes && entities.otpLikeCodes.length > 0) {
    parts.push(`${entities.otpLikeCodes.length} кодов`);
  }

  if (entities.bankAccounts && entities.bankAccounts.length > 0) {
    parts.push(`${entities.bankAccounts.length} банковских счетов`);
  }

  return parts.length > 0 ? `Обнаружено: ${parts.join(', ')}` : 'Сущности не обнаружены';
}
