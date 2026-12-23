export type SupportedLanguage = 'en' | 'te' | 'hi';
export type LanguagePreference = SupportedLanguage | 'auto';

export type TaxIntent =
  | 'regime_comparison'
  | 'calculation_explanation'
  | 'deduction_explanation'
  | 'tax_saving_opportunities'
  | 'tax_terminology'
  | 'eligibility_question'
  | 'follow_up'
  | 'general_tax_info'
  | 'off_topic_or_ambiguous';

export interface NlpAnalysisResult {
  normalizedText: string;
  detectedLanguage: SupportedLanguage;
  responseLanguage: SupportedLanguage;
  intent: TaxIntent;
  sectionsMentioned: string[];
  needsTaxEngineContext: boolean;
  isFollowUp: boolean;
}

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
};

export function getLanguageLabel(lang: SupportedLanguage): string {
  return LANGUAGE_LABELS[lang];
}

const TYPO_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bregim\b|\bregiem\b|\brezime\b/gi, 'regime'],
  [/\bdeducton\b|\bdeductions?\s+secton\b|\bdiduction\b|\bdeducation\b/gi, 'deduction'],
  [/\bsalery\b|\bsalry\b/gi, 'salary'],
  [/\bexmption\b|\bexemtion\b/gi, 'exemption'],
  [/\bincom\b|\bincme\b/gi, 'income'],
  [/\brebte\b|\breabet\b/gi, 'rebate'],
  [/\bsurcarge\b|\bsurcharg\b/gi, 'surcharge'],
  [/\bmargnal\b/gi, 'marginal'],
  [/\bstanderd\b|\bstandrd\b/gi, 'standard'],
  [/\beligble\b|\beligibity\b/gi, 'eligible'],
  [/\bcalculat\b|\bcalclate\b|\bcaluculate\b/gi, 'calculate'],
  [/\bsavng\b|\bsavigns\b/gi, 'saving'],
  [/\bcomparision\b|\bcomaprison\b/gi, 'comparison'],
];

export function normalizeQuery(text: string): string {
  let out = text.trim().replace(/\s+/g, ' ');
  for (const [pattern, replacement] of TYPO_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
const HINDI_SCRIPT_RE = /[\u0900-\u097F]/;

// Distinct romanized Telugu (Tenglish) markers
const ROMAN_TELUGU_MARKERS = [
  'ante',
  'enti',
  'entha',
  'cheppu',
  'cheyyi',
  'cheyandi',
  'cheyali',
  'telugu lo',
  'telugulo',
  'ela',
  'kavali',
  'unnadi',
  'ledu',
  'naa',
  'naku',
  'meeru',
  'batti',
  'paduthundi',
  'thagginchali',
  'ekkuva',
  'takkuva',
  'artham',
  'chupinchu',
  'vivarinchu',
];

// Distinct romanized Hindi (Hinglish) markers
const ROMAN_HINDI_MARKERS = [
  'kya hai',
  'kaise',
  'kitna',
  'kitni',
  'batao',
  'bataiye',
  'samjhao',
  'hindi me',
  'hindi mein',
  'mera',
  'meri',
  'mere',
  'bachaye',
  'bachao',
  'bachana',
  'zyada',
  'jyada',
  'kam',
  'milega',
  'lagega',
  'kyun',
  'kyu',
  'hota hai',
  'hoti hai',
  'chahiye',
  'sakta',
  'sakti',
  'farq',
  'fark',
  'mein',
  'aur',
];

export function detectLanguage(rawText: string): SupportedLanguage {
  if (TELUGU_SCRIPT_RE.test(rawText)) return 'te';
  if (HINDI_SCRIPT_RE.test(rawText)) return 'hi';

  const lower = rawText.toLowerCase();
  let teScore = 0;
  let hiScore = 0;

  for (const m of ROMAN_TELUGU_MARKERS) {
    const re = new RegExp(`\\b${m.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (re.test(lower)) teScore += m.includes(' ') ? 2 : 1;
  }

  for (const m of ROMAN_HINDI_MARKERS) {
    const re = new RegExp(`\\b${m.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (re.test(lower)) hiScore += m.includes(' ') ? 2 : 1;
  }

  if (teScore > hiScore && teScore >= 1) return 'te';
  if (hiScore > teScore && hiScore >= 1) return 'hi';
  return 'en';
}

export function extractTaxSections(text: string): string[] {
  const sections = new Set<string>();
  const checks: Array<[RegExp, string]> = [
    [/\b80\s*ccd\s*\(?\s*1\s*b\s*\)?/i, '80CCD(1B)'],
    [/\b80\s*ccd\s*\(?\s*2\s*\)?/i, '80CCD(2)'],
    [/\b80\s*ttb\b/i, '80TTB'],
    [/\b80\s*tta\b/i, '80TTA'],
    [/\b80\s*c\b/i, '80C'],
    [/\b80\s*d\b/i, '80D'],
    [/\b80\s*e\b/i, '80E'],
    [/\b80\s*g\b/i, '80G'],
    [/\b24\s*\(?\s*b\s*\)?/i, '24(b)'],
    [/\b87\s*a\b/i, '87A'],
    [/\b115\s*bac\b/i, '115BAC'],
    [/\bhra\b|\b10\s*\(?\s*13\s*a\s*\)?/i, 'HRA'],
    [/\bstandard\s+deduction\b/i, 'Standard Deduction'],
    [/\bprofessional\s+tax\b|\b16\s*\(?\s*iii\s*\)?/i, '16(iii)'],
  ];
  for (const [re, label] of checks) {
    if (re.test(text)) sections.add(label);
  }
  return Array.from(sections);
}

export function identifyIntent(
  normalizedText: string,
  hasPreviousAssistantTurn: boolean,
  sectionsMentioned: string[]
): TaxIntent {
  const lower = normalizedText.toLowerCase();

  // Check completely unrelated / off-topic prompts first
  const offTopicRe =
    /\b(weather|cricket|movie|recipe|biryani|joke|football|bitcoin price|stock tip|write a poem|sing a song|translate hello|who won)\b/i;
  const asciiTaxRe =
    /\b(tax|taxes|regime|slab|deduction|deductions|exemption|exemptions|rebate|surcharge|cess|salary|income|hra|nps|elss|ppf|epf|itr|80c|80d|80ccd|80e|80g|80tta|80ttb|24b|24\(b\)|87a|tds|pension|rent|loan|marginal|relief|fy|ay|saving|savings|save|rupee|lakh|crore|nri|senior|capital gain|crypto|vda|form 16|ais|pan|refund|budget|eligib\w*)\b/i;
  const indicTaxRe =
    /(పన్ను|పన్నులు|ఆదాయ|రెజిమ్|రెజీమ్|డిడక్షన్|మినహాయింపు|స్లాబ్|రిబేట్|ఆదా|कर|टैक्स|वेतन|बचत|कटौती|रिबेट|स्लैब|रेजीम|छूट|गणना)/;
  const isTaxRelated = asciiTaxRe.test(lower) || indicTaxRe.test(normalizedText) || sectionsMentioned.length > 0;

  if (offTopicRe.test(lower) && !isTaxRelated) {
    return 'off_topic_or_ambiguous';
  }

  // Short ambiguous queries without context
  const trimmedWords = lower.split(/\s+/).filter(Boolean);
  if (trimmedWords.length <= 2 && !isTaxRelated) {
    if (
      hasPreviousAssistantTurn &&
      /\b(why|more|example|explain|details|again|telugu|hindi|english|continue|how|entha|enduku|kyun|aur|inkem|mari)\b/i.test(
        lower
      )
    ) {
      return 'follow_up';
    }
    return 'off_topic_or_ambiguous';
  }

  // Follow-up expressions referencing earlier messages
  if (
    hasPreviousAssistantTurn &&
    /\b(explain more|in detail|give example|simple example|what about that|tell me more|same in telugu|same in hindi|repeat in|previous|above|that regime|this regime|why is it|why so|what next|and what about|ek aur example|inko example|udaharana)\b/i.test(
      lower
    )
  ) {
    return 'follow_up';
  }

  // Regime comparison (ASCII + Telugu/Hindi substring checks since \b breaks on Indic scripts)
  if (
    /\b(old vs new|new vs old|compare|comparison|difference between|which regime|better regime|higher in this regime|switch regime|farq|fark|antaram)\b/i.test(
      lower
    ) ||
    /(మధ్య తేడా|తేడా|తులన|పాత.*కొత్త|కొత్త.*పాత|तुलना|अंतर|पुराना.*नया|नया.*पुराना)/.test(
      normalizedText
    )
  ) {
    return 'regime_comparison';
  }

  // Tax-saving opportunities (check before calculation_explanation so "Mera tax kaise bachaye" routes here)
  if (
    /\b(how to save|save tax|save more|tax saving|optimi[sz]e|reduce tax|lower tax|tips|opportunities|best way to invest|thagginchali|bachaye|bachao|bachana)\b/i.test(
      lower
    ) ||
    /(తగ్గించాలి|ఆదా|बचाएं|बचाऊं|बचत)/.test(normalizedText)
  ) {
    return 'tax_saving_opportunities';
  }

  // Step-by-step calculation explanation
  if (
    /\b(step by step|explain my tax|my calculation|breakdown|how is my tax|calculate my|why is my tax|my tax liability|tax entha|mera tax|naa tax)\b/i.test(
      lower
    ) ||
    /(నా పన్ను|పన్ను ఎంత|मेरा टैक्स|कितना लगेगा|गणना|లెక్కింపు)/.test(normalizedText)
  ) {
    return 'calculation_explanation';
  }

  // Eligibility & statutory limit questions (check before generic "what is")
  if (
    /\b(eligib\w*|can i claim|am i eligible|who can claim|applicable to me|limit|maximum limit|cap for|patrata)\b/i.test(
      lower
    ) ||
    /(అర్హత|पात्र|मिल सकता)/.test(normalizedText)
  ) {
    return 'eligibility_question';
  }

  // Tax terminology ("what is X", "X ante enti", "X kya hai")
  if (
    /\b(what is|what does|meaning of|define|explain|ante enti|ante|artham|kya hai|kya hota)\b/i.test(
      lower
    ) ||
    /(मतलब|क्या है|అంటే ఏంటి|అర్థం)/.test(normalizedText)
  ) {
    if (sectionsMentioned.length > 0) {
      return 'deduction_explanation';
    }
    return 'tax_terminology';
  }

  if (sectionsMentioned.length > 0) {
    return 'deduction_explanation';
  }

  if (isTaxRelated) {
    return 'general_tax_info';
  }

  return 'off_topic_or_ambiguous';
}

export function analyzeUserMessage(
  rawText: string,
  preferredLanguage: LanguagePreference = 'auto',
  hasPreviousAssistantTurn = false
): NlpAnalysisResult {
  const normalizedText = normalizeQuery(rawText);
  const detectedLanguage = detectLanguage(rawText);
  const responseLanguage: SupportedLanguage =
    preferredLanguage === 'auto' ? detectedLanguage : preferredLanguage;
  const sectionsMentioned = extractTaxSections(normalizedText);
  const intent = identifyIntent(normalizedText, hasPreviousAssistantTurn, sectionsMentioned);
  const needsTaxEngineContext = [
    'regime_comparison',
    'calculation_explanation',
    'tax_saving_opportunities',
    'eligibility_question',
    'follow_up',
  ].includes(intent);

  return {
    normalizedText,
    detectedLanguage,
    responseLanguage,
    intent,
    sectionsMentioned,
    needsTaxEngineContext,
    isFollowUp: intent === 'follow_up',
  };
}

export interface ResponseValidationResult {
  valid: boolean;
  warnings: string[];
  sanitizedText: string;
}

const SENSITIVE_REQUEST_RE = /\b(enter your pan|provide your pan|share your pan|send your aadhaar|aadhaar number|bank account number|give me your password|otp)\b/i;

export function validateAssistantResponse(
  responseText: string,
  financialYear: string,
  assessmentYear: string
): ResponseValidationResult {
  const warnings: string[] = [];
  let sanitizedText = responseText.trim();

  if (SENSITIVE_REQUEST_RE.test(sanitizedText)) {
    warnings.push('Response attempted to ask for sensitive identifiers; removed advisory note.');
    sanitizedText = sanitizedText.replace(SENSITIVE_REQUEST_RE, '[redacted — never share personal identifiers]');
  }

  const mentionsYear =
    /FY\s*202\d-\d{2}/i.test(sanitizedText) ||
    /AY\s*202\d-\d{2}/i.test(sanitizedText) ||
    /2025.?26|2024.?25|2026.?27/.test(sanitizedText);

  if (!mentionsYear && sanitizedText.length > 80) {
    sanitizedText += `\n\n_Applies to ${financialYear} (${assessmentYear}). Verify with Form 16/AIS or a Chartered Accountant before filing._`;
  }

  return {
    valid: warnings.length === 0 && sanitizedText.length > 0,
    warnings,
    sanitizedText,
  };
}

export function getIntentLabel(intent: TaxIntent): string {
  const labels: Record<TaxIntent, string> = {
    regime_comparison: 'Regime Comparison',
    calculation_explanation: 'Calculation Explanation',
    deduction_explanation: 'Deduction Guide',
    tax_saving_opportunities: 'Tax-Saving Ideas',
    tax_terminology: 'Tax Terminology',
    eligibility_question: 'Eligibility Check',
    follow_up: 'Follow-Up Context',
    general_tax_info: 'General Tax Info',
    off_topic_or_ambiguous: 'Clarification Needed',
  };
  return labels[intent];
}
