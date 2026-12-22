import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  ReferenceLine,
} from 'recharts';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  formatINR,
  formatINRCompact,
  generateIncomeCurve,
  SAMPLE_PERSONAS,
  type TaxComparison,
  type TaxInput,
} from '../lib/taxEngine';
import type { NavSection } from './Sidebar';

interface OverviewViewProps {
  input: TaxInput;
  comparison: TaxComparison;
  onSelectPersona: (personaInput: TaxInput) => void;
  onNavigate: (section: NavSection) => void;
}

export function OverviewView({
  input,
  comparison,
  onSelectPersona,
  onNavigate,
}: OverviewViewProps) {
  const { newRegime, oldRegime, recommendedRegime, taxSavings, breakevenAdditionalDeduction } = comparison;
  const best = recommendedRegime === 'new' ? newRegime : oldRegime;

  const barData = useMemo(
    () => [
      {
        metric: 'Taxable Income',
        'New Regime': newRegime.roundedTaxableIncome,
        'Old Regime': oldRegime.roundedTaxableIncome,
      },
      {
        metric: 'Base Slab Tax',
        'New Regime': newRegime.baseTax,
        'Old Regime': oldRegime.baseTax,
      },
      {
        metric: 'Final Tax Payable',
        'New Regime': newRegime.totalTaxPayable,
        'Old Regime': oldRegime.totalTaxPayable,
      },
    ],
    [newRegime, oldRegime]
  );

  const curveData = useMemo(() => generateIncomeCurve(input), [input]);

  const breakdownRows = [
    { label: 'Gross Total Income', newVal: newRegime.grossTotalIncome, oldVal: oldRegime.grossTotalIncome },
    { label: 'Standard Deduction', newVal: -newRegime.standardDeduction, oldVal: -oldRegime.standardDeduction },
    { label: 'HRA Exemption u/s 10(13A)', newVal: 0, oldVal: -oldRegime.hraExemption },
    { label: 'Professional Tax u/s 16(iii)', newVal: 0, oldVal: -oldRegime.professionalTaxDeduction },
    { label: 'Home Loan Interest u/s 24(b)', newVal: 0, oldVal: -oldRegime.sec24bDeduction },
    { label: 'Section 80C Investments', newVal: 0, oldVal: -oldRegime.sec80CDeduction },
    { label: 'Section 80CCD(1B) Self NPS', newVal: 0, oldVal: -oldRegime.sec80CCD1BDeduction },
    { label: 'Section 80CCD(2) Employer NPS', newVal: -newRegime.sec80CCD2Deduction, oldVal: -oldRegime.sec80CCD2Deduction },
    { label: 'Section 80D Health Insurance', newVal: 0, oldVal: -oldRegime.sec80DDeduction },
    { label: 'Sec 80E, 80G, 80TTA/TTB & Others', newVal: 0, oldVal: -(oldRegime.sec80EDeduction + oldRegime.sec80GDeduction + oldRegime.sec80TTATB + oldRegime.secOtherDeduction) },
    { label: 'Taxable Income (u/s 288A)', newVal: newRegime.roundedTaxableIncome, oldVal: oldRegime.roundedTaxableIncome, strong: true },
    { label: 'Income Tax on Slabs', newVal: newRegime.baseTax, oldVal: oldRegime.baseTax },
    { label: 'Rebate u/s 87A & Marginal Relief', newVal: -(newRegime.rebate87A + newRegime.marginalRelief87A), oldVal: -(oldRegime.rebate87A + oldRegime.marginalRelief87A) },
    { label: 'Surcharge (net of relief)', newVal: newRegime.surcharge - newRegime.surchargeMarginalRelief, oldVal: oldRegime.surcharge - oldRegime.surchargeMarginalRelief },
    { label: 'Health & Education Cess (4%)', newVal: newRegime.healthAndEducationCess, oldVal: oldRegime.healthAndEducationCess },
    { label: 'Total Tax Payable (u/s 288B)', newVal: newRegime.totalTaxPayable, oldVal: oldRegime.totalTaxPayable, highlight: true },
  ];

  return (
    <div className="space-y-6">
      {/* Sample Persona Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            FY 2025–26 Tax Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {input.planName} · {input.isSalaried ? 'Salaried / Pensioner' : 'Self-Employed / Business'} ·{' '}
            {input.ageCategory === 'below_60'
              ? 'Below 60 yrs'
              : input.ageCategory === 'senior_60_79'
              ? 'Senior (60–79 yrs)'
              : 'Super Senior (80+ yrs)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
          {SAMPLE_PERSONAS.map((persona) => {
            const active = input.planName === persona.input.planName;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => onSelectPersona({ ...persona.input })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={persona.subtitle}
              >
                {persona.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary KPI Row (Flat hairline surfaces, tabular numerals) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Gross Total Income</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {formatINR(best.grossTotalIncome)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            Annual pre-tax total
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Recommended Regime</div>
          <div className="flex items-center gap-2 mt-2">
            <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" />
            <span className="text-xl font-display font-semibold text-slate-900">
              {recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'}
            </span>
          </div>
          <div className="text-xs text-teal-700 font-medium mt-1.5 tabular-nums">
            {taxSavings > 0 ? `Saves ${formatINR(taxSavings)} / year` : 'Equal tax in both regimes'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Lowest Tax Payable</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {formatINR(best.totalTaxPayable)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Effective rate {best.effectiveTaxRate.toFixed(2)}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Estimated Monthly Take-Home</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {formatINR(best.netMonthlyTakeHome)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            After income tax &amp; 4% cess
          </div>
        </div>
      </div>

      {/* Insight Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="max-w-3xl space-y-1.5">
          <h2 className="text-base font-semibold text-slate-900">
            {taxSavings > 0
              ? `The ${recommendedRegime === 'new' ? 'New Tax Regime' : 'Old Tax Regime'} saves you ${formatINR(taxSavings)} this year`
              : 'Both regimes result in identical tax liability'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {recommendedRegime === 'new'
              ? breakevenAdditionalDeduction > 0
                ? `With your current deductions of ${formatINR(oldRegime.totalDeductionsAndExemptions)} under the Old Regime, the New Regime (with ₹75,000 standard deduction and revised Budget 2025 slabs) is ahead. You would need ${formatINR(breakevenAdditionalDeduction)} in additional Old Regime deductions to break even.`
                : 'Your taxable income falls under the New Regime Section 87A rebate threshold (₹12,00,000), keeping your tax liability low with simpler compliance.'
              : `Your exemptions and deductions totaling ${formatINR(oldRegime.totalDeductionsAndExemptions)} outweigh the lower slab rates of the New Tax Regime. Keep investment proofs ready for Sections 80C, 80D, HRA, and 24(b).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('optimiser')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            Find Tax Savings
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            Ask AI Advisor
          </button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Old vs New Regime Comparison</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Taxable income, slab tax, and final payable amount (INR)
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v)} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={62} />
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="New Regime" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={52} />
                <Bar dataKey="Old Regime" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 mt-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-700" />
              New Tax Regime (Budget 2025)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-700" />
              Old Tax Regime
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Tax Liability Curve by Gross Income</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Holding your current deduction amounts constant across income levels
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="incomeLabel" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v)} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={62} />
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  labelFormatter={(label) => `Gross Income: ${label}`}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <ReferenceLine x="₹12.75L" stroke="#94a3b8" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="newTax" name="New Regime Tax" stroke="#0f766e" strokeWidth={2.25} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="oldTax" name="Old Regime Tax" stroke="#334155" strokeWidth={2.25} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="text-xs text-slate-500 mt-3">
            Note: Salaried individuals pay ₹0 under the New Regime up to ₹12,75,000 gross salary after the ₹75,000 standard deduction and Section 87A rebate.
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Regime-Wise Tax Computation Ledger</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete FY 2025–26 (AY 2026–27) line-item calculation
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calculator')}
            className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
          >
            Edit income &amp; deductions
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-medium">
                <th className="text-left py-3 px-6">Component</th>
                <th className="text-right py-3 px-6">
                  New Regime {recommendedRegime === 'new' ? '(Optimal)' : ''}
                </th>
                <th className="text-right py-3 px-6">
                  Old Regime {recommendedRegime === 'old' ? '(Optimal)' : ''}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {breakdownRows.map((row) => (
                <tr
                  key={row.label}
                  className={
                    row.highlight
                      ? 'bg-slate-50 font-semibold text-slate-900'
                      : row.strong
                      ? 'font-semibold text-slate-900'
                      : 'text-slate-700 hover:bg-slate-50/70'
                  }
                >
                  <td className="py-2.5 px-6">{row.label}</td>
                  <td
                    className={`py-2.5 px-6 text-right font-mono tabular-nums ${
                      row.highlight && recommendedRegime === 'new' ? 'text-teal-700' : ''
                    }`}
                  >
                    {row.newVal < 0 ? `−${formatINR(Math.abs(row.newVal))}` : formatINR(row.newVal)}
                  </td>
                  <td
                    className={`py-2.5 px-6 text-right font-mono tabular-nums ${
                      row.highlight && recommendedRegime === 'old' ? 'text-teal-700' : ''
                    }`}
                  >
                    {row.oldVal < 0 ? `−${formatINR(Math.abs(row.oldVal))}` : formatINR(row.oldVal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
