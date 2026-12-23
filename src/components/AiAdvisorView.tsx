import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Loader2,
  Check,
  ShieldCheck,
  ArrowRight,
  FileText,
  Trash2,
  RotateCcw,
  Globe,
  BookOpen,
} from 'lucide-react';
import { formatINR, type TaxComparison, type TaxInput } from '../lib/taxEngine';
import { loadLocalChat, saveLocalChat, clearLocalChat } from '../lib/historyStore';

interface AiAdvisorViewProps {
  input: TaxInput;
  comparison: TaxComparison;
  onApplyParsedInput: (next: TaxInput) => void;
}

interface ParsedResponse {
  extracted: Partial<TaxInput>;
  summary: string;
  assumptions: string[];
}

interface OptimizationReport {
  executiveSummary: string;
  regimeVerdict: string;
  estimatedAdditionalSavings: number;
  recommendations: Array<{
    title: string;
    section: string;
    priority: 'High' | 'Medium' | 'Low';
    regimeScope: string;
    action: string;
    estimatedTaxSavingINR: number;
    lockInAndRiskNote: string;
    whyRelevant: string;
  }>;
  governanceNote: string;
}

interface ChatMeta {
  detectedLanguage: string;
  detectedLanguageLabel: string;
  responseLanguage: string;
  responseLanguageLabel: string;
  intent: string;
  intentLabel: string;
  sectionsMentioned: string[];
  needsTaxEngineContext: boolean;
  financialYear: string;
  assessmentYear: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: ChatMeta;
  validationWarnings?: string[];
}

type PreferredLanguage = 'auto' | 'en' | 'te' | 'hi';
type AdvisorTab = 'chat' | 'report' | 'parser';

interface StoredChatState {
  messages: ChatMessage[];
  preferredLanguage: PreferredLanguage;
  simpleMode: boolean;
}

const AVATAR_SRC = '/src/assets/images/ai_advisor_avatar_3d_1798018750683.jpg';

const LANGUAGE_OPTIONS: Array<{ value: PreferredLanguage; label: string }> = [
  { value: 'auto', label: 'Auto-Detect' },
  { value: 'en', label: 'English' },
  { value: 'te', label: 'తెలుగు' },
  { value: 'hi', label: 'हिन्दी' },
];

const QUICK_PROMPTS = [
  'What is the difference between old and new tax regime?',
  '80C ante enti? Simple Telugu lo explain cheyyi.',
  'Old aur New regime mein kya farq hai?',
  'Explain my tax calculation step by step.',
  'Which deductions should I check for eligibility?',
];

const SAMPLE_NLP_TEXT =
  'I am 34 years old working in a private IT company in Bangalore. Annual salary is ₹21,00,000 (Basic ₹10,50,000, HRA ₹4,20,000, special allowance ₹6,30,000). I pay ₹34,000 monthly rent, invest ₹1,20,000 in EPF and ELSS, pay ₹22,000 health insurance for self and ₹45,000 for my senior citizen parents, and have ₹28,000 FD interest.';

function buildWelcomeMessage(comparison: TaxComparison): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    text: `Welcome to TaxWise AI Assistant. Your anonymized ${comparison.financialYear} (${comparison.assessmentYear}) summary is loaded: gross income ${formatINR(
      comparison.newRegime.grossTotalIncome
    )}, where the ${comparison.recommendedRegime === 'new' ? 'New' : 'Old'} Regime currently saves ${formatINR(
      comparison.taxSavings
    )}. Ask me anything in English, Telugu (or Tenglish), or Hindi (or Hinglish).`,
  };
}

function buildAnonymizedSnapshot(input: TaxInput, comparison: TaxComparison) {
  return {
    financialYear: comparison.financialYear,
    assessmentYear: comparison.assessmentYear,
    ageCategory: input.ageCategory,
    isSalaried: input.isSalaried,
    isResident: input.isResident ?? true,
    hasSpecialRateIncome: Boolean(input.hasSpecialRateIncome),
    employmentSector: input.employmentSector,
    cityType: input.cityType,
    parentsAreSenior: input.parentsAreSenior,
    grossTotalIncome: comparison.newRegime.grossTotalIncome,
    basicSalary: input.basicSalary,
    hraExemptionEligible: comparison.hraDetails.eligibleExemption,
    deductionsClaimed: {
      sec80C: input.sec80C,
      sec80CCD1B: input.sec80CCD1B,
      sec80CCD2: input.sec80CCD2,
      sec80DSelf: input.sec80DSelf,
      sec80DParents: input.sec80DParents,
      sec24bHomeLoanInterest: input.sec24bHomeLoanInterest,
      sec80EEducationLoan: input.sec80EEducationLoan,
      sec80GDonations: input.sec80GDonations,
    },
    newRegime: {
      taxableIncome: comparison.newRegime.roundedTaxableIncome,
      totalTaxPayable: comparison.newRegime.totalTaxPayable,
      effectiveTaxRate: Number(comparison.newRegime.effectiveTaxRate.toFixed(2)),
    },
    oldRegime: {
      taxableIncome: comparison.oldRegime.roundedTaxableIncome,
      totalTaxPayable: comparison.oldRegime.totalTaxPayable,
      effectiveTaxRate: Number(comparison.oldRegime.effectiveTaxRate.toFixed(2)),
    },
    recommendedRegime: comparison.recommendedRegime,
    taxSavings: comparison.taxSavings,
    breakevenAdditionalDeduction: comparison.breakevenAdditionalDeduction,
  };
}

export function AiAdvisorView({ input, comparison, onApplyParsedInput }: AiAdvisorViewProps) {
  const [activeTab, setActiveTab] = useState<AdvisorTab>('chat');

  const [chatState, setChatState] = useState<StoredChatState>(() => {
    const saved = loadLocalChat<Partial<StoredChatState> | null>(null);
    const validMsgs =
      saved && Array.isArray(saved.messages) && saved.messages.length > 0
        ? saved.messages.filter(
            (m): m is ChatMessage =>
              Boolean(m) &&
              typeof m.id === 'string' &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.text === 'string'
          )
        : [buildWelcomeMessage(comparison)];

    const validLang: PreferredLanguage =
      saved?.preferredLanguage === 'en' ||
      saved?.preferredLanguage === 'te' ||
      saved?.preferredLanguage === 'hi' ||
      saved?.preferredLanguage === 'auto'
        ? saved.preferredLanguage
        : 'auto';

    return {
      messages: validMsgs.length > 0 ? validMsgs : [buildWelcomeMessage(comparison)],
      preferredLanguage: validLang,
      simpleMode: Boolean(saved?.simpleMode),
    };
  });

  const { messages, preferredLanguage, simpleMode } = chatState;
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Optimisation report state
  const [report, setReport] = useState<OptimizationReport | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState('');

  // NLP parser state
  const [nlpText, setNlpText] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedResponse | null>(null);
  const [nlpBusy, setNlpBusy] = useState(false);
  const [nlpError, setNlpError] = useState('');
  const [nlpApplied, setNlpApplied] = useState(false);

  // Persist chat safely to localStorage
  useEffect(() => {
    const cleanMessages = messages.filter((m) => m.text.trim().length > 0).slice(-30);
    if (cleanMessages.length > 0) {
      saveLocalChat<StoredChatState>({
        messages: cleanMessages,
        preferredLanguage,
        simpleMode,
      });
    }
  }, [messages, preferredLanguage, simpleMode]);

  // Refresh welcome message automatically if user hasn't started chatting yet
  useEffect(() => {
    setChatState((prev) => {
      if (prev.messages.length === 1 && prev.messages[0].id === 'welcome') {
        const nextWelcome = buildWelcomeMessage(comparison);
        if (prev.messages[0].text === nextWelcome.text) return prev;
        return { ...prev, messages: [nextWelcome] };
      }
      return prev;
    });
  }, [
    comparison.financialYear,
    comparison.assessmentYear,
    comparison.newRegime.grossTotalIncome,
    comparison.recommendedRegime,
    comparison.taxSavings,
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatBusy]);

  const handleClearChat = useCallback(() => {
    clearLocalChat();
    setChatError('');
    setLastFailedPrompt(null);
    setChatState((prev) => ({
      ...prev,
      messages: [buildWelcomeMessage(comparison)],
    }));
  }, [comparison]);

  const sendChatMessage = async (textToSend?: string, isRetry = false) => {
    const queryText = (textToSend ?? chatInput).trim();
    if (!queryText || chatBusy) return;

    setChatError('');
    setLastFailedPrompt(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: queryText,
    };
    const assistantId = `a_${Date.now() + 1}`;
    const baseMessages = isRetry
      ? messages.filter(
          (m, idx) => !(idx === messages.length - 1 && m.role === 'user' && m.text === queryText)
        )
      : messages;
    const nextHistory = [...baseMessages, userMsg];

    setChatState((prev) => ({
      ...prev,
      messages: [...nextHistory, { id: assistantId, role: 'assistant', text: '' }],
    }));
    if (!isRetry) setChatInput('');
    setChatBusy(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          snapshot: buildAnonymizedSnapshot(input, comparison),
          preferredLanguage,
          simpleMode,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Streaming response unavailable.');

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let receivedMeta: ChatMeta | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          const payload = JSON.parse(payloadStr);

          if (payload.error) {
            throw new Error(payload.error);
          }

          if (payload.meta) {
            receivedMeta = payload.meta as ChatMeta;
            setChatState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === assistantId ? { ...m, meta: receivedMeta } : m
              ),
            }));
          }

          if (typeof payload.text === 'string' && payload.text.length > 0) {
            accumulated += payload.text;
            setChatState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === assistantId ? { ...m, text: accumulated, meta: receivedMeta } : m
              ),
            }));
          }

          if (payload.done) {
            const finalText =
              typeof payload.validatedText === 'string' && payload.validatedText.trim().length > 0
                ? payload.validatedText
                : accumulated;
            const warnings = Array.isArray(payload.validationWarnings)
              ? payload.validationWarnings.filter((w: unknown) => typeof w === 'string')
              : [];

            setChatState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      text: finalText,
                      meta: receivedMeta,
                      validationWarnings: warnings.length > 0 ? warnings : undefined,
                    }
                  : m
              ),
            }));
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach TaxWise AI Assistant.';
      setChatError(msg);
      setLastFailedPrompt(queryText);
      setChatState((prev) => ({
        ...prev,
        messages: prev.messages.filter((m) => m.id !== assistantId || m.text.length > 0),
      }));
    } finally {
      setChatBusy(false);
    }
  };

  const generateReport = async () => {
    setReportBusy(true);
    setReportError('');
    try {
      const response = await fetch('/api/ai/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot: buildAnonymizedSnapshot(input, comparison) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Unable to generate report (${response.status})`);
      }
      setReport(data as OptimizationReport);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Failed to generate AI recommendations.');
    } finally {
      setReportBusy(false);
    }
  };

  const parseDescription = async () => {
    if (!nlpText.trim()) return;
    setNlpBusy(true);
    setNlpError('');
    setNlpApplied(false);
    try {
      const response = await fetch('/api/ai/parse-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: nlpText }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Parsing failed (${response.status})`);
      }
      setParsedResult(data as ParsedResponse);
    } catch (err) {
      setNlpError(err instanceof Error ? err.message : 'Unable to parse description.');
    } finally {
      setNlpBusy(false);
    }
  };

  const applyParsedValues = () => {
    if (!parsedResult) return;
    onApplyParsedInput({
      ...input,
      ...parsedResult.extracted,
      planName: `AI Parsed ${comparison.financialYear} Profile`,
    });
    setNlpApplied(true);
  };

  return (
    <div className="space-y-6 animate-panel">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3.5">
          <img
            src={AVATAR_SRC}
            alt="TaxWise AI Assistant avatar"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200/80 shadow-xs"
          />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              TaxWise AI Assistant
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Multilingual NLP tax guidance in English, Telugu, and Hindi for {comparison.financialYear} ({comparison.assessmentYear}).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'chat'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Advisory Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'report'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Optimisation Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('parser')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'parser'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NLP Profile Entry
          </button>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-start gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-600">
        <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-800">Privacy &amp; Governance:</strong> Only anonymized numerical figures are sent to the AI model—never your name, email, PAN, or Aadhaar. Guidance covers {comparison.financialYear} educational estimates; verify with a Chartered Accountant before filing ITR.
        </p>
      </div>

      {/* TAB 1: Multilingual NLP Streaming Chat */}
      {activeTab === 'chat' && (
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[560px] max-h-[720px] shadow-xs">
          {/* Chat Controls Toolbar */}
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 rounded-t-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <Globe className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="font-medium text-slate-600">Language</span>
                <select
                  aria-label="Preferred response language"
                  value={preferredLanguage}
                  onChange={(e) =>
                    setChatState((prev) => ({
                      ...prev,
                      preferredLanguage: e.target.value as PreferredLanguage,
                    }))
                  }
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 text-xs font-medium text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={simpleMode}
                  onChange={(e) =>
                    setChatState((prev) => ({ ...prev, simpleMode: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <BookOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="font-medium text-slate-700">Simple Explanation Mode</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleClearChat}
              disabled={chatBusy}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-md hover:bg-slate-200/60 transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <img
                    src={AVATAR_SRC}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover shrink-0 mt-0.5 border border-slate-200"
                  />
                )}

                <div className={`max-w-2xl space-y-1.5 ${m.role === 'user' ? 'items-end flex flex-col' : ''}`}>
                  <div
                    className={`rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#0b1224] text-white'
                        : 'bg-slate-50 text-slate-800 border border-slate-200/80'
                    }`}
                  >
                    {m.text ? (
                      m.text
                    ) : chatBusy ? (
                      <span className="inline-flex items-center gap-1.5 text-slate-500 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-pulse motion-reduce:animate-none" />
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600/70 animate-pulse motion-reduce:animate-none" />
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600/40 animate-pulse motion-reduce:animate-none" />
                        <span className="ml-1">Analyzing {comparison.financialYear} tax rules…</span>
                      </span>
                    ) : (
                      ''
                    )}
                  </div>

                  {/* Quiet unboxed NLP metadata (no pill enclosures) */}
                  {m.role === 'assistant' && m.meta && m.text && (
                    <p className="text-[11px] text-slate-500 px-1">
                      Detected: {m.meta.detectedLanguageLabel} · Reply: {m.meta.responseLanguageLabel} · Intent: {m.meta.intentLabel}
                      {m.meta.sectionsMentioned.length > 0
                        ? ` · Sections: ${m.meta.sectionsMentioned.join(', ')}`
                        : ''}
                    </p>
                  )}

                  {m.role === 'assistant' && m.validationWarnings && m.validationWarnings.length > 0 && (
                    <p className="text-[11px] text-amber-800 px-1">
                      Note: {m.validationWarnings.join(' · ')}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {chatError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex flex-wrap items-center justify-between gap-3">
                <span>{chatError}</span>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    disabled={chatBusy}
                    onClick={() => sendChatMessage(lastFailedPrompt, true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-red-900 bg-white border border-red-300 rounded-md hover:bg-red-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                )}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Starter Prompts & Input */}
          <div className="px-5 pt-3 pb-4 border-t border-slate-200 space-y-3 bg-slate-50/50 rounded-b-xl">
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatBusy}
                  onClick={() => sendChatMessage(q)}
                  className="text-xs text-slate-700 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 hover:border-teal-700 hover:text-teal-800 transition-colors disabled:opacity-50 text-left"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChatMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={2000}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask in English, Telugu, Tenglish, Hindi, or Hinglish…"
                className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
              />
              <button
                type="submit"
                disabled={chatBusy || !chatInput.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {chatBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: Structured Optimisation Report */}
      {activeTab === 'report' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Personalised AI Optimisation Report
              </h2>
              <p className="text-xs text-slate-500">
                Generates ranked, statute-backed {comparison.financialYear} tax-saving recommendations using your {formatINR(comparison.newRegime.grossTotalIncome)} income profile
              </p>
            </div>
            <button
              type="button"
              onClick={generateReport}
              disabled={reportBusy}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {reportBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {report ? 'Regenerate Report' : 'Generate AI Report'}
            </button>
          </div>

          {reportError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {reportError}
            </div>
          )}

          {reportBusy && !report && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin text-teal-700 mx-auto mb-3" />
              Evaluating {comparison.financialYear} slabs, deductions, and regime crossover opportunities…
            </div>
          )}

          {report && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">Executive Summary</h3>
                  <span className="text-sm font-mono font-semibold text-teal-700 tabular-nums">
                    Potential extra saving: {formatINR(report.estimatedAdditionalSavings || 0)}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{report.executiveSummary}</p>
                <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <strong className="text-slate-800">Regime verdict:</strong> {report.regimeVerdict}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.recommendations.map((rec, idx) => (
                  <div key={`${rec.section}-${idx}`} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="text-xs text-slate-500">
                      {rec.section} · {rec.regimeScope} · {rec.priority} priority
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{rec.title}</h4>
                    <p className="text-sm text-slate-700 leading-relaxed">{rec.action}</p>
                    <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Estimated Annual Saving</span>
                        <span className="font-mono font-semibold text-teal-700 tabular-nums">
                          {formatINR(rec.estimatedTaxSavingINR || 0)}
                        </span>
                      </div>
                      <p className="text-slate-500 pt-1">
                        <strong className="text-slate-700">Why relevant:</strong> {rec.whyRelevant}
                      </p>
                      <p className="text-slate-500">
                        <strong className="text-slate-700">Lock-in / risk:</strong> {rec.lockInAndRiskNote}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                <strong className="text-slate-800">AI Governance Note:</strong> {report.governanceNote}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Natural Language Income & Deduction Parser */}
      {activeTab === 'parser' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Describe Your Finances in Plain English
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  AI extracts annual salary, rent, city type, and deductions directly into the calculator
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNlpText(SAMPLE_NLP_TEXT)}
                className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
              >
                Load example
              </button>
            </div>

            <textarea
              rows={7}
              maxLength={3000}
              value={nlpText}
              onChange={(e) => setNlpText(e.target.value)}
              placeholder="Example: I earn ₹18 lakh salary in Mumbai, pay ₹30,000 monthly rent, invest ₹1.5L in 80C, ₹50k in NPS, and ₹25k health insurance…"
              className="w-full p-3.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700 leading-relaxed"
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {nlpText.length} / 3,000 chars
              </span>
              <button
                type="button"
                onClick={parseDescription}
                disabled={nlpBusy || nlpText.trim().length < 10}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50"
              >
                {nlpBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                Extract Figures
              </button>
            </div>

            {nlpError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {nlpError}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Extracted Values Preview</h3>
            {!parsedResult ? (
              <p className="text-sm text-slate-500 leading-relaxed">
                Submit a short description on the left to review the extracted {comparison.financialYear} income and deduction fields before applying them.
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed">{parsedResult.summary}</p>
                <div className="divide-y divide-slate-100 text-xs border-y border-slate-100">
                  {[
                    ['Basic Salary', parsedResult.extracted.basicSalary],
                    ['HRA Received', parsedResult.extracted.hraReceived],
                    ['Special Allowances', parsedResult.extracted.specialAllowances],
                    ['Annual Rent Paid', parsedResult.extracted.annualRentPaid],
                    [
                      'FD / Savings Interest',
                      (parsedResult.extracted.savingsInterest || 0) +
                        (parsedResult.extracted.fdOtherInterest || 0),
                    ],
                    ['Section 80C', parsedResult.extracted.sec80C],
                    ['Section 80CCD(1B)', parsedResult.extracted.sec80CCD1B],
                    ['Section 80CCD(2)', parsedResult.extracted.sec80CCD2],
                    [
                      'Section 80D (Self + Parents)',
                      (parsedResult.extracted.sec80DSelf || 0) +
                        (parsedResult.extracted.sec80DParents || 0),
                    ],
                    ['Section 24(b) Home Loan', parsedResult.extracted.sec24bHomeLoanInterest],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)} className="flex justify-between py-2">
                      <span className="text-slate-600">{lbl}</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {formatINR(Number(val || 0))}
                      </span>
                    </div>
                  ))}
                </div>

                {parsedResult.assumptions.length > 0 && (
                  <div className="text-xs text-slate-500 space-y-1">
                    <div className="font-medium text-slate-700">Assumptions made</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {parsedResult.assumptions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  onClick={applyParsedValues}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0b1224] rounded-lg hover:bg-slate-800 transition-colors"
                >
                  {nlpApplied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Applied to Calculator
                    </>
                  ) : (
                    'Apply Extracted Profile'
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
