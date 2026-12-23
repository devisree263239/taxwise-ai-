import { AlertTriangle } from 'lucide-react';

const NEW_SLABS_25_26 = [
  { range: 'Up to ₹4,00,000', rate: 'Nil' },
  { range: '₹4,00,001 – ₹8,00,000', rate: '5%' },
  { range: '₹8,00,001 – ₹12,00,000', rate: '10%' },
  { range: '₹12,00,001 – ₹16,00,000', rate: '15%' },
  { range: '₹16,00,001 – ₹20,00,000', rate: '20%' },
  { range: '₹20,00,001 – ₹24,00,000', rate: '25%' },
  { range: 'Above ₹24,00,000', rate: '30%' },
];

const NEW_SLABS_24_25 = [
  { range: 'Up to ₹3,00,000', rate: 'Nil' },
  { range: '₹3,00,001 – ₹7,00,000', rate: '5%' },
  { range: '₹7,00,001 – ₹10,00,000', rate: '10%' },
  { range: '₹10,00,001 – ₹12,00,000', rate: '15%' },
  { range: '₹12,00,001 – ₹15,00,000', rate: '20%' },
  { range: 'Above ₹15,00,000', rate: '30%' },
];

const OLD_SLABS = [
  { range: 'Up to ₹2,50,000 (₹3L Sr / ₹5L Super Sr)', rate: 'Nil' },
  { range: '₹2,50,001 – ₹5,00,000', rate: '5%' },
  { range: '₹5,00,001 – ₹10,00,000', rate: '20%' },
  { range: 'Above ₹10,00,000', rate: '30%' },
];

const DEDUCTIONS = [
  {
    section: 'Standard Deduction',
    limit: '₹75,000 (New) / ₹50,000 (Old)',
    regimes: 'Both',
    examples: 'Automatic for salaried employees and pensioners.',
  },
  {
    section: 'Section 80CCD(2)',
    limit: '14% of Basic (New / Govt) · 10% (Old Pvt)',
    regimes: 'Both',
    examples: 'Employer contribution to National Pension System (NPS).',
  },
  {
    section: 'Section 80C',
    limit: '₹1,50,000',
    regimes: 'Old only',
    examples: 'EPF, PPF, ELSS Mutual Funds, Life Insurance, NSC, Tuition Fees, Home Loan Principal.',
  },
  {
    section: 'Section 80CCD(1B)',
    limit: '₹50,000',
    regimes: 'Old only',
    examples: 'Additional voluntary self contribution to NPS Tier-I.',
  },
  {
    section: 'Section 80D',
    limit: '₹25,000–₹1,00,000',
    regimes: 'Old only',
    examples: 'Health insurance for self/family (₹25k/₹50k sr) + parents (₹25k/₹50k sr).',
  },
  {
    section: 'HRA u/s 10(13A)',
    limit: 'Min of 3 statutory formulas',
    regimes: 'Old only',
    examples: 'Minimum of actual HRA, Rent − 10% Basic, and 50% (Metro) / 40% (Non-Metro) Basic.',
  },
  {
    section: 'Section 24(b)',
    limit: '₹2,00,000',
    regimes: 'Old only',
    examples: 'Home loan interest payable on a self-occupied residential property.',
  },
  {
    section: 'Section 80E',
    limit: 'No upper cap (8 yrs)',
    regimes: 'Old only',
    examples: 'Interest paid on higher education loan from recognized institutions.',
  },
  {
    section: 'Section 80TTA / 80TTB',
    limit: '₹10,000 (<60) / ₹50,000 (60+)',
    regimes: 'Old only',
    examples: 'Savings account interest (80TTA) or savings + FD interest for seniors (80TTB).',
  },
];

const CURRICULUM = [
  {
    num: '01',
    title: 'Understand Indian Tax Planning Concepts',
    detail:
      'Interactive comparison tables and reference slabs covering FY 2024–25 and FY 2025–26 Old vs New Regimes, income heads, Section 87A rebate, and Chapter VI-A deductions.',
  },
  {
    num: '02',
    title: 'Analyze Income and Deduction Requirements',
    detail:
      'Guided 5-step calculator with live statutory cap meters, HRA formula evaluation, validation warnings, and plain-English NLP extraction.',
  },
  {
    num: '03',
    title: 'Apply Tax Calculation and Web Architecture',
    detail:
      'Full-stack TypeScript web application pairing a pure deterministic multi-year tax engine (110+ automated tests) with server-side Express AI endpoints and cloud persistence.',
  },
  {
    num: '04',
    title: 'Evaluate Tax Optimisation and AI Recommendations',
    detail:
      'What-If simulator, breakeven deduction finder, tax-saved-per-rupee ROI matrix, multilingual NLP assistant (English/Telugu/Hindi), and statute-backed recommendations.',
  },
  {
    num: '05',
    title: 'Authentication, Governance, and Financial Reporting',
    detail:
      'Google Sign-In with strict per-user Firestore security rules, privacy-first anonymized AI context, printable A4 PDF reports, and CSV/JSON exports.',
  },
];

export function TaxGuideView() {
  return (
    <div className="space-y-6 animate-panel">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Multi-Year Tax Guide &amp; Curriculum
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Side-by-side reference slabs for FY 2025–26 and FY 2024–25, deduction caps, special-rate exclusions, and the five project objectives implemented in TaxWise AI.
        </p>
      </div>

      {/* Multi-Year Slab Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 bg-[#0b1224] text-white">
            <h2 className="text-sm font-semibold">New Regime · FY 2025–26</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              AY 2026–27 · 87A rebate up to ₹60,000 (taxable ≤ ₹12L)
            </p>
          </div>
          <table className="w-full text-xs flex-1">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-medium text-slate-600">
                <th className="text-left py-2.5 px-5">Taxable Income Slab</th>
                <th className="text-right py-2.5 px-5">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {NEW_SLABS_25_26.map((s) => (
                <tr key={s.range}>
                  <td className="py-2.5 px-5 text-slate-700">{s.range}</td>
                  <td className="py-2.5 px-5 text-right font-mono font-medium text-slate-900 tabular-nums">
                    {s.rate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">New Regime · FY 2024–25</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              AY 2025–26 · 87A rebate up to ₹25,000 (taxable ≤ ₹7L)
            </p>
          </div>
          <table className="w-full text-xs flex-1">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-medium text-slate-600">
                <th className="text-left py-2.5 px-5">Taxable Income Slab</th>
                <th className="text-right py-2.5 px-5">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {NEW_SLABS_24_25.map((s) => (
                <tr key={s.range}>
                  <td className="py-2.5 px-5 text-slate-700">{s.range}</td>
                  <td className="py-2.5 px-5 text-right font-mono font-medium text-slate-900 tabular-nums">
                    {s.rate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
            Standard deduction: ₹75,000 for salaried employees in both FY 2024–25 and FY 2025–26.
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Old Regime (Both Years)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Optional · 87A rebate up to ₹12,500 (taxable ≤ ₹5L)
            </p>
          </div>
          <table className="w-full text-xs flex-1">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-medium text-slate-600">
                <th className="text-left py-2.5 px-5">Taxable Income Slab</th>
                <th className="text-right py-2.5 px-5">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OLD_SLABS.map((s) => (
                <tr key={s.range}>
                  <td className="py-2.5 px-5 text-slate-700">{s.range}</td>
                  <td className="py-2.5 px-5 text-right font-mono font-medium text-slate-900 tabular-nums">
                    {s.rate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-slate-800">Marginal Relief (FY 2025–26 New):</strong> At ₹12.1L taxable, base tax is capped at the ₹10k excess (+ 4% cess = ₹10,400) instead of ₹61,500.
          </div>
        </div>
      </div>

      {/* Special-Rate & NRI Exclusions Callout */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-5 py-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-1 leading-relaxed">
          <p className="font-semibold">Scope &amp; Special-Rate Exclusions</p>
          <p>
            TaxWise AI computes normal slab-rate income tax accurately for resident individuals. It intentionally flags—rather than guessing—special-rate incomes such as equity STCG (Sec 111A at 20%), equity LTCG (Sec 112A at 12.5% above ₹1.25L), Virtual Digital Assets / Crypto (Sec 115BBH at 30%), and lottery winnings. Non-Resident Indians (NRIs) are ineligible for Section 87A rebate; consult a Chartered Accountant for DTAA and Form 67 filings.
          </p>
        </div>
      </div>

      {/* Deductions Reference */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Key Statutory Deduction Sections</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="text-left py-2.5 px-6">Section</th>
                <th className="text-left py-2.5 px-4">Maximum Limit</th>
                <th className="text-left py-2.5 px-4">Regime</th>
                <th className="text-left py-2.5 px-6">Eligible Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DEDUCTIONS.map((d) => (
                <tr key={d.section} className="hover:bg-slate-50/70">
                  <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">{d.section}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">{d.limit}</td>
                  <td className="py-3 px-4 text-xs text-teal-700 font-medium whitespace-nowrap">{d.regimes}</td>
                  <td className="py-3 px-6 text-xs text-slate-600">{d.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5-Stage Curriculum Mapping */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Project Curriculum Architecture</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            How the five learning objectives map directly to live modules in TaxWise AI
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {CURRICULUM.map((step) => (
            <div key={step.num} className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-5">
              <span className="font-mono text-xs font-semibold text-teal-700 shrink-0">{step.num}.</span>
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
