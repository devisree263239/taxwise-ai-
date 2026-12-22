const NEW_SLABS = [
  { range: 'Up to ₹4,00,000', rate: 'Nil' },
  { range: '₹4,00,001 – ₹8,00,000', rate: '5%' },
  { range: '₹8,00,001 – ₹12,00,000', rate: '10%' },
  { range: '₹12,00,001 – ₹16,00,000', rate: '15%' },
  { range: '₹16,00,001 – ₹20,00,000', rate: '20%' },
  { range: '₹20,00,001 – ₹24,00,000', rate: '25%' },
  { range: 'Above ₹24,00,000', rate: '30%' },
];

const OLD_SLABS = [
  { range: 'Up to ₹2,50,000 (₹3L Sr / ₹5L Super Sr)', rate: 'Nil' },
  { range: '₹2,50,001 – ₹5,00,000', rate: '5%' },
  { range: '₹5,00,001 – ₹10,00,000', rate: '20%' },
  { range: 'Above ₹10,00,000', rate: '30%' },
];

const DEDUCTIONS = [
  { section: 'Standard Deduction', limit: '₹75,000 (New) / ₹50,000 (Old)', regimes: 'Both', examples: 'Automatic for salaried employees and pensioners.' },
  { section: 'Section 80CCD(2)', limit: '14% of Basic (New / Govt) · 10% (Old Pvt)', regimes: 'Both', examples: 'Employer contribution to National Pension System (NPS).' },
  { section: 'Section 80C', limit: '₹1,50,000', regimes: 'Old only', examples: 'EPF, PPF, ELSS Mutual Funds, Life Insurance, NSC, Tuition Fees, Home Loan Principal.' },
  { section: 'Section 80CCD(1B)', limit: '₹50,000', regimes: 'Old only', examples: 'Additional voluntary self contribution to NPS Tier-I.' },
  { section: 'Section 80D', limit: '₹25,000–₹1,00,000', regimes: 'Old only', examples: 'Health insurance for self/family (₹25k/₹50k sr) + parents (₹25k/₹50k sr).' },
  { section: 'HRA u/s 10(13A)', limit: 'Min of 3 statutory formulas', regimes: 'Old only', examples: 'Minimum of actual HRA, Rent − 10% Basic, and 50% (Metro) / 40% (Non-Metro) Basic.' },
  { section: 'Section 24(b)', limit: '₹2,00,000', regimes: 'Old only', examples: 'Home loan interest payable on a self-occupied residential property.' },
  { section: 'Section 80E', limit: 'No upper cap (8 yrs)', regimes: 'Old only', examples: 'Interest paid on higher education loan from recognized institutions.' },
  { section: 'Section 80TTA / 80TTB', limit: '₹10,000 (<60) / ₹50,000 (60+)', regimes: 'Old only', examples: 'Savings account interest (80TTA) or savings + FD interest for seniors (80TTB).' },
];

const CURRICULUM = [
  {
    num: '01',
    title: 'Understand Indian Tax Planning Concepts',
    detail: 'Interactive comparison tables and reference slabs covering FY 2025–26 Old vs New Regimes, income heads, Section 87A rebate, and Chapter VI-A deductions.',
  },
  {
    num: '02',
    title: 'Analyze Income and Deduction Requirements',
    detail: 'Structured calculator with live statutory cap meters, HRA formula evaluation, and plain-English NLP extraction powered by Gemini structured JSON output.',
  },
  {
    num: '03',
    title: 'Apply Tax Calculation and Web Architecture',
    detail: 'Full-stack TypeScript web application pairing a pure deterministic FY 2025–26 tax engine with server-side Express AI endpoints and cloud persistence.',
  },
  {
    num: '04',
    title: 'Evaluate Tax Optimisation and AI Recommendations',
    detail: 'What-If simulator, breakeven deduction finder, tax-saved-per-rupee ROI matrix, and AI-generated recommendations with explicit relevance and lock-in explanations.',
  },
  {
    num: '05',
    title: 'Authentication, Governance, and Financial Reporting',
    detail: 'Google Sign-In with strict per-user Firestore security rules, privacy-first anonymized AI context, printable A4 PDF reports, and CSV/JSON exports.',
  },
];

export function TaxGuideView() {
  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          FY 2025–26 Tax Guide &amp; Curriculum
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Reference slabs, deduction limits, marginal relief rules, and the five project objectives implemented in this system.
        </p>
      </div>

      {/* Slab Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">New Tax Regime Slabs (Default)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Union Budget 2025 · Sec 87A rebate up to ₹60,000 for taxable income ≤ ₹12L
            </p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="text-left py-2.5 px-6">Taxable Income Slab</th>
                <th className="text-right py-2.5 px-6">Tax Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {NEW_SLABS.map((s) => (
                <tr key={s.range}>
                  <td className="py-2.5 px-6 text-slate-700">{s.range}</td>
                  <td className="py-2.5 px-6 text-right font-mono font-medium text-slate-900 tabular-nums">{s.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Old Tax Regime Slabs (Optional)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sec 87A rebate up to ₹12,500 for taxable income ≤ ₹5L
            </p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="text-left py-2.5 px-6">Taxable Income Slab</th>
                <th className="text-right py-2.5 px-6">Tax Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OLD_SLABS.map((s) => (
                <tr key={s.range}>
                  <td className="py-2.5 px-6 text-slate-700">{s.range}</td>
                  <td className="py-2.5 px-6 text-right font-mono font-medium text-slate-900 tabular-nums">{s.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-800">Worked Marginal Relief Example (New Regime):</strong> If your taxable income is ₹12,10,000, normal slab tax would be ₹61,500. With marginal relief, base tax is capped at the ₹10,000 excess above ₹12,00,000 (plus 4% cess = ₹10,400).
          </div>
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
            How the five learning objectives map directly to live modules in this application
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
