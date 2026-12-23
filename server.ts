import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  analyzeUserMessage,
  getIntentLabel,
  getLanguageLabel,
  validateAssistantResponse,
  type LanguagePreference,
} from './src/lib/nlpPipeline.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Check Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API key is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key was rejected or lacks permission. Please verify your key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached for AI requests. Please wait a moment and try again.',
    };
  }
  return { status: 500, message: raw || 'Unable to process AI request right now.' };
}

function sanitizeNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(Math.round(n), 500000000);
}

const TAX_SYSTEM_INSTRUCTION = `You are TaxWise AI Assistant — an expert, friendly Indian Income Tax Planning Advisor for ordinary taxpayers.

Verified multi-year Indian income tax rules you MUST follow strictly:

1) Financial Year 2025-26 (Assessment Year 2026-27) — Union Budget 2025:
- New Tax Regime (Default, Sec 115BAC):
  • Standard Deduction: ₹75,000 (salaried/pensioners)
  • Slabs: ₹0–4L: 0%, ₹4L–8L: 5%, ₹8L–12L: 10%, ₹12L–16L: 15%, ₹16L–20L: 20%, ₹20L–24L: 25%, Above ₹24L: 30%
  • Section 87A Rebate: up to ₹60,000 if taxable income ≤ ₹12,00,000 (effectively ₹12,75,000 gross salary tax-free for salaried residents)
  • Marginal Relief applies just above ₹12,00,000 taxable income so tax does not exceed excess income over ₹12L
  • Employer NPS u/s 80CCD(2): allowed up to 14% of Basic Salary
  • Surcharge capped at 25% (even above ₹5 crore)
  • Health & Education Cess: 4%
- Old Tax Regime (Optional):
  • Standard Deduction: ₹50,000 (salaried/pensioners)
  • Slabs (<60): ₹0–2.5L: 0%, ₹2.5–5L: 5%, ₹5–10L: 20%, >₹10L: 30%
  • Senior (60–79): ₹0–3L: 0%. Super Senior (80+): ₹0–5L: 0%.
  • Section 87A Rebate: up to ₹12,500 if taxable income ≤ ₹5,00,000 (residents only)
  • Deductions: Sec 80C (₹1.5L), 80CCD(1B) (₹50k), 80CCD(2) (10% private / 14% govt of Basic), 80D (₹25k self / ₹50k senior + ₹25k/₹50k parents), 24(b) home loan interest (₹2L self-occupied), HRA u/s 10(13A), Professional Tax u/s 16(iii) (₹2,500), 80E, 80G, 80TTA (₹10k) / 80TTB (₹50k senior).
  • Surcharge up to 37% above ₹5 crore; 4% Cess.

2) Financial Year 2024-25 (Assessment Year 2025-26) — Union Budget 2024:
- New Tax Regime: Standard Deduction ₹75,000; Slabs: ₹0–3L 0%, ₹3–7L 5%, ₹7–10L 10%, ₹10–12L 15%, ₹12–15L 20%, >₹15L 30%; Sec 87A Rebate up to ₹25,000 for taxable income ≤ ₹7,00,000 (+ marginal relief); 80CCD(2) 14% of Basic; Cess 4%.
- Old Tax Regime: Same classic slabs and deductions as above.

Accuracy & Safety Rules (NON-NEGOTIABLE):
- NEVER independently calculate final tax liability when a verified deterministic snapshot is provided; ALWAYS quote the exact verified figures from the snapshot.
- NEVER invent tax deductions, exemptions, legal sections, or fabricated rupee savings.
- Clearly note special-rate incomes (Equity STCG 111A @ 20%, LTCG 112A @ 12.5%, Crypto/VDA 115BBH @ 30%) and NRI restrictions (no Sec 87A rebate).
- Format all amounts in Indian Rupees with Indian digit grouping (e.g., ₹12,75,000).
- NEVER ask the user for PAN, Aadhaar, bank account numbers, OTPs, or passwords.
- Explicitly mention the relevant Financial Year and Assessment Year.
- Always state clearly when something is uncertain or deserves Chartered Accountant review.`;

function buildLanguageInstruction(lang: 'en' | 'te' | 'hi'): string {
  if (lang === 'te') {
    return 'LANGUAGE REQUIREMENT: Respond in clear, natural, everyday Telugu (తెలుగు). Keep Indian tax section codes (80C, 80D, HRA, NPS, 87A, FY 2025-26, AY 2026-27) and ₹ amounts clearly readable alongside Telugu explanations.';
  }
  if (lang === 'hi') {
    return 'LANGUAGE REQUIREMENT: Respond in clear, natural, everyday Hindi (हिन्दी). Keep Indian tax section codes (80C, 80D, HRA, NPS, 87A, FY 2025-26, AY 2026-27) and ₹ amounts clearly readable alongside Hindi explanations.';
  }
  return 'LANGUAGE REQUIREMENT: Respond in clear, simple, everyday English.';
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Cross-browser compatibility & safe security headers
  // same-origin-allow-popups preserves Google Sign-In popup communication in Chrome/Edge
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      service: 'TaxWise AI Backend',
      supportedYears: ['FY 2025-26', 'FY 2024-25'],
      supportedLanguages: ['en', 'te', 'hi'],
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // 1. Natural Language Income & Deduction Parser
  app.post('/api/ai/parse-profile', async (req: Request, res: Response) => {
    try {
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const requestedFy = req.body?.financialYear === 'FY 2024-25' ? 'FY 2024-25' : 'FY 2025-26';
      if (!description || description.length < 10) {
        res.status(400).json({ error: 'Please describe your income and deductions in at least a sentence.' });
        return;
      }
      if (description.length > 3000) {
        res.status(400).json({ error: 'Description is too long. Please keep it under 3,000 characters.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${TAX_SYSTEM_INSTRUCTION}\nExtract annual INR figures from the user's description (supports English, Telugu, Hindi, Hinglish, or Tenglish). Convert monthly amounts to annual (x12) and lakhs/crores accurately (1L = 100000, 1Cr = 10000000). If a value is not mentioned, set it to 0. If total salary is given without Basic split, estimate Basic at 50% and explain that assumption clearly in assumptions[].`,
        input: `Parse this Indian taxpayer profile for ${requestedFy}:\n"${description}"`,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              ageCategory: { type: 'string', enum: ['below_60', 'senior_60_79', 'super_senior_80_plus'] },
              isSalaried: { type: 'boolean' },
              employmentSector: { type: 'string', enum: ['private', 'government'] },
              cityType: { type: 'string', enum: ['metro', 'non_metro'] },
              parentsAreSenior: { type: 'boolean' },
              basicSalary: { type: 'number' },
              hraReceived: { type: 'number' },
              specialAllowances: { type: 'number' },
              savingsInterest: { type: 'number' },
              fdOtherInterest: { type: 'number' },
              rentalIncomeNet: { type: 'number' },
              businessIncome: { type: 'number' },
              otherTaxableIncome: { type: 'number' },
              annualRentPaid: { type: 'number' },
              professionalTax: { type: 'number' },
              sec80C: { type: 'number' },
              sec80CCD1B: { type: 'number' },
              sec80CCD2: { type: 'number' },
              sec80DSelf: { type: 'number' },
              sec80DParents: { type: 'number' },
              sec24bHomeLoanInterest: { type: 'number' },
              sec80EEducationLoan: { type: 'number' },
              sec80GDonations: { type: 'number' },
              secOtherDeductions: { type: 'number' },
              summary: { type: 'string', description: 'Short 1-2 sentence confirmation of what was extracted.' },
              assumptions: {
                type: 'array',
                items: { type: 'string' },
                description: 'Any assumptions made (e.g., Basic assumed 50%, metro classification, monthly converted to annual).',
              },
            },
            required: [
              'ageCategory',
              'isSalaried',
              'employmentSector',
              'cityType',
              'parentsAreSenior',
              'basicSalary',
              'hraReceived',
              'specialAllowances',
              'savingsInterest',
              'fdOtherInterest',
              'rentalIncomeNet',
              'businessIncome',
              'otherTaxableIncome',
              'annualRentPaid',
              'professionalTax',
              'sec80C',
              'sec80CCD1B',
              'sec80CCD2',
              'sec80DSelf',
              'sec80DParents',
              'sec24bHomeLoanInterest',
              'sec80EEducationLoan',
              'sec80GDonations',
              'secOtherDeductions',
              'summary',
              'assumptions',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson);

      res.json({
        extracted: {
          ageCategory: ['below_60', 'senior_60_79', 'super_senior_80_plus'].includes(parsed.ageCategory)
            ? parsed.ageCategory
            : 'below_60',
          isSalaried: Boolean(parsed.isSalaried),
          employmentSector: parsed.employmentSector === 'government' ? 'government' : 'private',
          cityType: parsed.cityType === 'non_metro' ? 'non_metro' : 'metro',
          parentsAreSenior: Boolean(parsed.parentsAreSenior),
          basicSalary: sanitizeNumber(parsed.basicSalary),
          hraReceived: sanitizeNumber(parsed.hraReceived),
          specialAllowances: sanitizeNumber(parsed.specialAllowances),
          savingsInterest: sanitizeNumber(parsed.savingsInterest),
          fdOtherInterest: sanitizeNumber(parsed.fdOtherInterest),
          rentalIncomeNet: sanitizeNumber(parsed.rentalIncomeNet),
          businessIncome: sanitizeNumber(parsed.businessIncome),
          otherTaxableIncome: sanitizeNumber(parsed.otherTaxableIncome),
          annualRentPaid: sanitizeNumber(parsed.annualRentPaid),
          professionalTax: Math.min(sanitizeNumber(parsed.professionalTax), 2500),
          sec80C: sanitizeNumber(parsed.sec80C),
          sec80CCD1B: sanitizeNumber(parsed.sec80CCD1B),
          sec80CCD2: sanitizeNumber(parsed.sec80CCD2),
          sec80DSelf: sanitizeNumber(parsed.sec80DSelf),
          sec80DParents: sanitizeNumber(parsed.sec80DParents),
          sec24bHomeLoanInterest: sanitizeNumber(parsed.sec24bHomeLoanInterest),
          sec80EEducationLoan: sanitizeNumber(parsed.sec80EEducationLoan),
          sec80GDonations: sanitizeNumber(parsed.sec80GDonations),
          secOtherDeductions: sanitizeNumber(parsed.secOtherDeductions),
        },
        summary: String(parsed.summary || 'Extracted tax figures from your description.'),
        assumptions: Array.isArray(parsed.assumptions)
          ? parsed.assumptions.slice(0, 6).map((a: unknown) => String(a))
          : [],
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Personalised Tax Optimisation Report (Structured JSON)
  app.post('/api/ai/optimize', async (req: Request, res: Response) => {
    try {
      const snapshot = req.body?.snapshot;
      if (!snapshot || typeof snapshot !== 'object') {
        res.status(400).json({ error: 'Tax calculation summary is required.' });
        return;
      }

      const fy = snapshot.financialYear === 'FY 2024-25' ? 'FY 2024-25' : 'FY 2025-26';
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${TAX_SYSTEM_INSTRUCTION}\nAnalyze the provided anonymized ${fy} deterministic tax engine snapshot. Produce 4 to 6 strictly actionable, statute-grounded tax-saving recommendations tailored to this exact taxpayer. Never invent savings that violate statutory caps. Quote exact verified tax figures from the snapshot, explain why the winning regime wins, highlight whether Section 80CCD(2) helps in the New Regime, and include a transparent governance note.`,
        input: `Anonymized ${fy} Deterministic Tax Engine Snapshot:\n${JSON.stringify(snapshot, null, 2)}`,
        generation_config: { thinking_level: 'medium' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveSummary: { type: 'string' },
              regimeVerdict: { type: 'string' },
              estimatedAdditionalSavings: { type: 'number' },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    section: { type: 'string' },
                    priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                    regimeScope: { type: 'string', enum: ['Both Regimes', 'New Regime', 'Old Regime'] },
                    action: { type: 'string' },
                    estimatedTaxSavingINR: { type: 'number' },
                    lockInAndRiskNote: { type: 'string' },
                    whyRelevant: { type: 'string' },
                  },
                  required: [
                    'title',
                    'section',
                    'priority',
                    'regimeScope',
                    'action',
                    'estimatedTaxSavingINR',
                    'lockInAndRiskNote',
                    'whyRelevant',
                  ],
                },
              },
              governanceNote: { type: 'string' },
            },
            required: [
              'executiveSummary',
              'regimeVerdict',
              'estimatedAdditionalSavings',
              'recommendations',
              'governanceNote',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Structured Multilingual NLP Conversational Pipeline (SSE)
  // User message -> Language detection -> Intent ID -> Context retrieval -> Tax engine snapshot -> Gemini -> Validation -> Response
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const snapshot = req.body?.snapshot ?? null;
      const rawPref = req.body?.preferredLanguage;
      const preferredLanguage: LanguagePreference =
        rawPref === 'en' || rawPref === 'te' || rawPref === 'hi' ? rawPref : 'auto';
      const simpleMode = req.body?.simpleMode !== false;

      if (messages.length === 0) {
        res.status(400).json({ error: 'Message list cannot be empty.' });
        return;
      }

      const trimmedHistory: Array<{ role: 'assistant' | 'user'; text: string }> = messages
        .slice(-12)
        .map((m: { role?: string; text?: string }) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          text: String(m.text || '').slice(0, 2000),
        }));

      const latestUserMessage = [...trimmedHistory].reverse().find((m) => m.role === 'user')?.text || '';
      const hasPreviousAssistantTurn = trimmedHistory.slice(0, -1).some((m) => m.role === 'assistant');

      // Stage 1 & 2: Deterministic Language Detection, Typo Normalization & Intent Identification
      const nlp = analyzeUserMessage(latestUserMessage, preferredLanguage, hasPreviousAssistantTurn);

      const fy = snapshot?.financialYear === 'FY 2024-25' ? 'FY 2024-25' : 'FY 2025-26';
      const ay = fy === 'FY 2024-25' ? 'AY 2025-26' : 'AY 2026-27';

      const conversationTranscript = trimmedHistory
        .map((m: { role: string; text: string }) => `${m.role === 'assistant' ? 'TaxWise AI' : 'Taxpayer'}: ${m.text}`)
        .join('\n\n');

      // Stage 3 & 4: Context & Deterministic Tax Engine Snapshot Retrieval
      const contextBlock =
        snapshot && (nlp.needsTaxEngineContext || nlp.intent !== 'off_topic_or_ambiguous')
          ? `Verified Deterministic Tax Engine Results (${fy} / ${ay}) — USE THESE EXACT NUMBERS, DO NOT RECOMPUTE:\n${JSON.stringify(snapshot)}\n\n`
          : '';

      const simpleExplanationGuide = simpleMode
        ? `SIMPLE EXPLANATION MODE (Active):
Write warmly for an ordinary person without jargon. When explaining a tax section or term, structure cleanly using:
1. Meaning (what it is in plain words)
2. Why it matters
3. Practical example (with realistic ₹ figures)
4. What to check next`
        : '';

      const intentGuidance =
        nlp.intent === 'off_topic_or_ambiguous'
          ? 'The user query appears unrelated to Indian income tax or ambiguous. Politely explain that TaxWise AI Assistant specializes in Indian income tax planning and ask how you can help with regimes, deductions, or tax calculations—offer 2 short example questions in the response language.'
          : `Detected User Intent: ${getIntentLabel(nlp.intent)}. Mentioned Sections: ${
              nlp.sectionsMentioned.length > 0 ? nlp.sectionsMentioned.join(', ') : 'None specifically'
            }. Answer the user's ACTUAL question directly without generic boilerplate.`;

      const ai = getGeminiClient();

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      // Emit NLP pipeline metadata first for transparent UI badges/labels
      res.write(
        `data: ${JSON.stringify({
          meta: {
            detectedLanguage: nlp.detectedLanguage,
            detectedLanguageLabel: getLanguageLabel(nlp.detectedLanguage),
            responseLanguage: nlp.responseLanguage,
            responseLanguageLabel: getLanguageLabel(nlp.responseLanguage),
            intent: nlp.intent,
            intentLabel: getIntentLabel(nlp.intent),
            sectionsMentioned: nlp.sectionsMentioned,
            needsTaxEngineContext: nlp.needsTaxEngineContext,
            financialYear: fy,
            assessmentYear: ay,
          },
        })}\n\n`
      );

      // Stage 5: Gemini Response Generation
      const stream = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${TAX_SYSTEM_INSTRUCTION}\n\n${buildLanguageInstruction(
          nlp.responseLanguage
        )}\n\n${simpleExplanationGuide}\n\n${intentGuidance}\n\nDo not output raw JSON or code blocks unless explicitly requested. Keep formatting clean and scannable.`,
        input: `${contextBlock}Normalized latest question: "${nlp.normalizedText}"\n\nConversation:\n${conversationTranscript}\n\nRespond directly as TaxWise AI Assistant for ${fy} (${ay}).`,
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      });

      let fullText = '';
      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          fullText += event.delta.text;
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }

      // Stage 6: Deterministic Response Validation
      const validation = validateAssistantResponse(fullText, fy, ay);
      res.write(
        `data: ${JSON.stringify({
          done: true,
          validatedText: validation.sanitizedText,
          validationWarnings: validation.warnings,
        })}\n\n`
      );
      res.end();
    } catch (err) {
      const formatted = formatGeminiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else {
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  // Mount Vite middleware in dev, or serve static dist in production
  const distPath = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (fs.existsSync(distPath) && process.env.npm_lifecycle_event !== 'dev');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '365d',
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TaxWise AI server running on http://localhost:${PORT} (mode: ${isProd ? 'production' : 'development'})`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
