import {
  analyzeUserMessage,
  detectLanguage,
  validateAssistantResponse,
} from '../src/lib/nlpPipeline.ts';

interface NlpTestCase {
  id: string;
  input: string;
  preferred?: 'auto' | 'en' | 'te' | 'hi';
  hasHistory?: boolean;
  expectedLang?: 'en' | 'te' | 'hi';
  expectedIntent?: string;
  expectedSection?: string;
}

const cases: NlpTestCase[] = [
  // English standard & regime comparisons
  { id: 'N01', input: 'What is the difference between old and new tax regime?', expectedLang: 'en', expectedIntent: 'regime_comparison' },
  { id: 'N02', input: 'Which regime is better for my salary?', expectedLang: 'en', expectedIntent: 'regime_comparison' },
  { id: 'N03', input: 'Why is my tax higher in this regime?', expectedLang: 'en', expectedIntent: 'regime_comparison' },
  { id: 'N04', input: 'Explain my tax calculation step by step.', expectedLang: 'en', expectedIntent: 'calculation_explanation' },
  { id: 'N05', input: 'Which deductions should I check for eligibility?', expectedLang: 'en', expectedIntent: 'eligibility_question' },
  { id: 'N06', input: 'How can I save more tax in FY 2025-26?', expectedLang: 'en', expectedIntent: 'tax_saving_opportunities' },
  { id: 'N07', input: 'Explain Section 80C deductions.', expectedLang: 'en', expectedIntent: 'deduction_explanation', expectedSection: '80C' },
  { id: 'N08', input: 'What is Employer NPS 80CCD(2) limit?', expectedLang: 'en', expectedIntent: 'eligibility_question', expectedSection: '80CCD(2)' },
  { id: 'N09', input: 'What is Section 80D health insurance cap?', expectedLang: 'en', expectedIntent: 'deduction_explanation', expectedSection: '80D' },
  { id: 'N10', input: 'How does HRA exemption work?', expectedLang: 'en', expectedIntent: 'deduction_explanation', expectedSection: 'HRA' },
  { id: 'N11', input: 'What is marginal relief under 87A?', expectedLang: 'en', expectedIntent: 'deduction_explanation', expectedSection: '87A' },
  { id: 'N12', input: 'What is cess?', expectedLang: 'en', expectedIntent: 'tax_terminology' },

  // Telugu (Unicode + Romanized Tenglish)
  { id: 'N13', input: '80C ante enti? Simple Telugu lo explain cheyyi.', expectedLang: 'te', expectedIntent: 'deduction_explanation', expectedSection: '80C' },
  { id: 'N14', input: 'పాత మరియు కొత్త పన్ను రెజిమ్ మధ్య తేడా ఏంటి?', expectedLang: 'te', expectedIntent: 'regime_comparison' },
  { id: 'N15', input: 'Naa tax entha paduthundi?', expectedLang: 'te', expectedIntent: 'calculation_explanation' },
  { id: 'N16', input: 'Tax ela thagginchali simple ga cheppu', expectedLang: 'te', expectedIntent: 'tax_saving_opportunities' },
  { id: 'N17', input: 'HRA exemption Telugu lo artham cheppandi', expectedLang: 'te', expectedIntent: 'deduction_explanation', expectedSection: 'HRA' },
  { id: 'N18', input: '80D ante enti?', expectedLang: 'te', expectedIntent: 'deduction_explanation', expectedSection: '80D' },

  // Hindi (Devanagari + Romanized Hinglish)
  { id: 'N19', input: 'Old aur New regime mein kya farq hai?', expectedLang: 'hi', expectedIntent: 'regime_comparison' },
  { id: 'N20', input: 'Mera tax kaise bachaye?', expectedLang: 'hi', expectedIntent: 'tax_saving_opportunities' },
  { id: 'N21', input: '80C kya hota hai Hindi me samjhao', expectedLang: 'hi', expectedIntent: 'deduction_explanation', expectedSection: '80C' },
  { id: 'N22', input: 'मेरा टैक्स कितना लगेगा?', expectedLang: 'hi', expectedIntent: 'calculation_explanation' },
  { id: 'N23', input: 'पुराना और नया टैक्स रेजीम में क्या अंतर है?', expectedLang: 'hi', expectedIntent: 'regime_comparison' },
  { id: 'N24', input: 'NPS 80CCD(1B) batao', expectedLang: 'hi', expectedIntent: 'deduction_explanation', expectedSection: '80CCD(1B)' },

  // Language override preference respected
  { id: 'N25', input: 'Explain 80C limit', preferred: 'te', expectedLang: 'te', expectedIntent: 'eligibility_question', expectedSection: '80C' },
  { id: 'N26', input: 'Explain 80C limit', preferred: 'hi', expectedLang: 'hi', expectedIntent: 'eligibility_question', expectedSection: '80C' },

  // Misspellings & noisy queries
  { id: 'N27', input: 'old vs new regim comaprison', expectedLang: 'en', expectedIntent: 'regime_comparison' },
  { id: 'N28', input: 'calclate my salery incom tax', expectedLang: 'en', expectedIntent: 'calculation_explanation' },
  { id: 'N29', input: '80c deducton rebte eligibity', expectedLang: 'en', expectedIntent: 'eligibility_question', expectedSection: '80C' },

  // Follow-up & short messages
  { id: 'N30', input: 'Give simple example', hasHistory: true, expectedLang: 'en', expectedIntent: 'follow_up' },
  { id: 'N31', input: 'more', hasHistory: true, expectedLang: 'en', expectedIntent: 'follow_up' },
  { id: 'N32', input: 'explain more', hasHistory: true, expectedLang: 'en', expectedIntent: 'follow_up' },

  // Unrelated / ambiguous queries
  { id: 'N33', input: 'What is the weather today?', expectedLang: 'en', expectedIntent: 'off_topic_or_ambiguous' },
  { id: 'N34', input: 'Give me a biryani recipe', expectedLang: 'en', expectedIntent: 'off_topic_or_ambiguous' },
  { id: 'N35', input: 'hello', expectedLang: 'en', expectedIntent: 'off_topic_or_ambiguous' },
  { id: 'N36', input: '80C 80D 24(b) compare', expectedLang: 'en', expectedIntent: 'regime_comparison', expectedSection: '80C' },
];

let passed = 0;
const failures: string[] = [];

for (const tc of cases) {
  const actual = analyzeUserMessage(tc.input, tc.preferred ?? 'auto', tc.hasHistory ?? false);
  const langOk = !tc.expectedLang || actual.responseLanguage === tc.expectedLang;
  const intentOk = !tc.expectedIntent || actual.intent === tc.expectedIntent;
  const secOk = !tc.expectedSection || actual.sectionsMentioned.includes(tc.expectedSection);

  if (langOk && intentOk && secOk) {
    passed++;
  } else {
    failures.push(
      `FAIL ${tc.id}: "${tc.input}" -> lang=${actual.responseLanguage} (exp ${tc.expectedLang}), intent=${actual.intent} (exp ${tc.expectedIntent}), sections=[${actual.sectionsMentioned.join(',')}] (exp ${tc.expectedSection ?? 'any'})`
    );
  }
}

// Validation safety checks
const sensitiveResp = validateAssistantResponse('Please enter your PAN and continue.', 'FY 2025-26', 'AY 2026-27');
if (sensitiveResp.warnings.length > 0 && !sensitiveResp.sanitizedText.toLowerCase().includes('enter your pan')) {
  passed++;
} else {
  failures.push('FAIL V01: Sensitive PAN prompt was not stripped.');
}

const yearMissingResp = validateAssistantResponse('Section 80C lets you claim up to ₹1,50,000 under the Old Regime through investments such as PPF, ELSS, and EPF contributions.', 'FY 2025-26', 'AY 2026-27');
if (yearMissingResp.sanitizedText.includes('FY 2025-26')) {
  passed++;
} else {
  failures.push('FAIL V02: Missing FY/AY tag was not appended.');
}

// Script detector sanity
const scriptTe = detectLanguage('ఆదాయపు పన్ను అంటే ఏమిటి?');
if (scriptTe === 'te') passed++; else failures.push(`FAIL V03: Telugu script detected as ${scriptTe}`);

const total = cases.length + 3;
console.log(`\n=== NLP PIPELINE AUTOMATED TEST REPORT ===`);
console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failures.length}`);
if (failures.length > 0) {
  for (const f of failures) console.log(' ', f);
  process.exit(1);
} else {
  console.log('ALL NLP PIPELINE TEST CASES PASSED.');
}
