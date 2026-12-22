import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Check, ShieldCheck, ArrowRight, FileText } from 'lucide-react';
import { formatINR, type TaxComparison, type TaxInput } from '../lib/taxEngine';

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

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

type AdvisorTab = 'chat' | 'report' | 'parser';

const QUICK_PROMPTS = [
  'Why does the winning regime beat the other for my income?',
  'How can Employer NPS u/s 80CCD(2) lower my New Regime tax?',
  'Compare ELSS vs PPF for Section 80C tax saving',
  'Explain Section 87A rebate and marginal relief for FY 2025–26',
];

const SAMPLE_NLP_TEXT =
  'I am 34 years old working in a private IT company in Bangalore. Annual salary is ₹21,00,000 (Basic ₹10,50,000, HRA ₹4,20,000, special allowance ₹6,30,000). I pay ₹34,000 monthly rent, invest ₹1,20,000 in EPF and ELSS, pay ₹22,000 health insurance for self and ₹45,000 for my senior citizen parents, and have ₹28,000 FD interest.';

function buildAnonymizedSnapshot(input: TaxInput, comparison: TaxComparison) {
  return {
    financialYear: 'FY 2025-26',
    ageCategory: input.ageCategory,
    isSalaried: input.isSalaried,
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

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `I have your anonymized FY 2025–26 summary loaded: gross income of ${formatINR(
        comparison.newRegime.grossTotalIncome
      )}, where the ${comparison.recommendedRegime === 'new' ? 'New' : 'Old'} Regime currently saves ${formatINR(
        comparison.taxSavings
      )}. Ask anything about slabs, deductions, NPS, HRA, or tax-saving strategies.`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');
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

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatBusy]);

  const sendChatMessage = async (textToSend?: string) => {
    const queryText = (textToSend ?? chatInput).trim();
    if (!queryText || chatBusy) return;

    setChatError('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: queryText,
    };
    const assistantId = `a_${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, { id: assistantId, role: 'assistant', text: '' }]);
    setChatInput('');
    setChatBusy(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          snapshot: buildAnonymizedSnapshot(input, comparison),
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
          if (payload.text) {
            accumulated += payload.text;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: accumulated } : m))
            );
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Advisor.';
      setChatError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.length > 0));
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
      planName: 'AI Parsed FY 2025–26 Profile',
    });
    setNlpApplied(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI Tax Advisor
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ask tax questions, generate personalised optimisation plans, or parse plain-English income details.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'chat' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Advisory Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'report' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Optimisation Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('parser')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'parser' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            NLP Profile Entry
          </button>
        </div>
      </div>

      {/* Privacy & Responsible AI Notice */}
      <div className="flex items-start gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-600">
        <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-800">Privacy &amp; Responsible AI:</strong> Only anonymized numerical figures are shared with the AI model—never your name, email, PAN, or Aadhaar. Recommendations are educational FY 2025–26 estimates and should be reviewed with a Chartered Accountant prior to filing.
        </p>
      </div>

      {/* TAB 1: Streaming Advisory Chat */}
      {activeTab === 'chat' && (
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[540px] max-h-[680px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 text-slate-800 border border-slate-200/80'
                  }`}
                >
                  {m.text || (chatBusy ? 'Analyzing FY 2025–26 provisions…' : '')}
                </div>
              </div>
            ))}
            {chatError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {chatError}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="px-5 pt-3 pb-4 border-t border-slate-200 space-y-3 bg-slate-50/50 rounded-b-xl">
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatBusy}
                  onClick={() => sendChatMessage(q)}
                  className="text-xs text-slate-700 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 hover:border-teal-700 hover:text-teal-800 transition-colors disabled:opacity-50"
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
                placeholder="Ask a question about Old vs New Regime, 80C, NPS, HRA, or marginal relief…"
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
                Generates ranked, statute-backed tax-saving recommendations using your current {formatINR(comparison.newRegime.grossTotalIncome)} income profile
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
              Evaluating FY 2025–26 slabs, deductions, and regime crossover opportunities…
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
                Submit a short description on the left to review the extracted FY 2025–26 income and deduction fields before applying them.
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
                    ['FD / Savings Interest', (parsedResult.extracted.savingsInterest || 0) + (parsedResult.extracted.fdOtherInterest || 0)],
                    ['Section 80C', parsedResult.extracted.sec80C],
                    ['Section 80CCD(1B)', parsedResult.extracted.sec80CCD1B],
                    ['Section 80CCD(2)', parsedResult.extracted.sec80CCD2],
                    ['Section 80D (Self + Parents)', (parsedResult.extracted.sec80DSelf || 0) + (parsedResult.extracted.sec80DParents || 0)],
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
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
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
