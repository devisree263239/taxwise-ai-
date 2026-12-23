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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { ArrowRight, CheckCircle2, Clock, Trash2, MessageSquareText } from 'lucide-react';
import {
  formatINR,
  formatINRCompact,
  generateIncomeCurve,
  getIncomeDistribution,
  SAMPLE_PERSONAS,
  STATUTORY_LIMITS,
  getEmployerNpsCap,
  getHealthInsuranceCaps,
  type FinancialYear,
  type TaxComparison,
  type TaxInput,
} from '../lib/taxEngine';
import type { HistoryEntry } from '../lib/historyStore';
import type { NavSection } from './Sidebar';

interface OverviewViewProps {
  input: TaxInput;
  comparison: TaxComparison;
  recentHistory: HistoryEntry[];
  onSelectPersona: (personaInput: TaxInput) => void;
  onChangeFinancialYear: (fy: FinancialYear) => void;
  onRestoreHistory: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
  onNavigate: (section: NavSection) => void;
}

export function OverviewView({
  input,
  comparison,
  recentHistory,
  onSelectPersona,
  onChangeFinancialYear,
  onRestoreHistory,
  onClearHistory,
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
  const incomeDist = useMemo(() => getIncomeDistribution(input), [input]);

  const deductionBars = useMemo(() => {
    const { totalCap: cap80D } = getHealthInsuranceCaps(input);
    const cap80CCD2 = getEmployerNpsCap(input, 'new');
    return [
      { name: '80C', Used: Math.min(input.sec80C, STATUTORY_LIMITS.sec80C), Cap: STATUTORY_LIMITS.sec80C },
      { name: '80CCD(1B)', Used: Math.min(input.sec80CCD1B, STATUTORY_LIMITS.sec80CCD1B), Cap: STATUTORY_LIMITS.sec80CCD1B },
      { name: '80CCD(2)', Used: Math.min(input.sec80CCD2, cap80CCD2), Cap: cap80CCD2 },
      { name: '80D', Used: Math.min(input.sec80DSelf + input.sec80DParents, cap80D), Cap: cap80D },
      { name: '24(b)', Used: Math.min(input.sec24bHomeLoanInterest, STATUTORY_LIMITS.sec24bSelfOccupied), Cap: STATUTORY_LIMITS.sec24bSelfOccupied },
    ].filter((d) => d.Cap > 0);
  }, [input]);

  return (
    <div className="space-y-6 animate-panel">
      {/* 1. Welcome Hero Banner with 3D Isometric Financial Planning Visual */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0b1224] text-white border border-slate-800">
        <img
          src="/src/assets/images/hero_tax_planning_1798018747745.jpg"
          alt="3D illustration of financial planning ledgers, rising emerald chart bars, and rupee coin"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-90 pointer-events-none"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0b1224] via-[#0b1224]/92 to-[#0b1224]/25 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <div className="text-xs font-medium text-teal-300 tracking-wide">
              TaxWise AI · {comparison.financialYear} ({comparison.assessmentYear})
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white leading-tight">
              Plan Smarter. Save More on Your Income Tax.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
              Compare Old and New Tax Regimes accurately, walk through a guided 5-step calculator, and ask TaxWise AI in English, Telugu, or Hindi.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('calculator')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-500 transition-colors whitespace-nowrap"
              >
                Start Guided Calculator
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-100 bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageSquareText className="w-4 h-4" />
                Ask TaxWise AI
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:items-end">
            {/* Financial Year Toggle */}
            <div className="flex items-center gap-1 p-1 bg-white/10 border border-white/15 rounded-lg w-fit" role="group" aria-label="Select Financial Year">
              {(['FY 2025-26', 'FY 2024-25'] as FinancialYear[]).map((fy) => {
                const active = (input.financialYear || 'FY 2025-26') === fy;
                return (
                  <button
                    key={fy}
                    type="button"
                    onClick={() => onChangeFinancialYear(fy)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    {fy}
                  </button>
                );
              })}
            </div>

            {/* Sample Scenario Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {SAMPLE_PERSONAS.map((persona) => {
                const active = input.planName === persona.input.planName;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() =>
                      onSelectPersona({
                        ...persona.input,
                        financialYear: input.financialYear || 'FY 2025-26',
                      })
                    }
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap border ${
                      active
                        ? 'bg-teal-600/90 text-white border-teal-500'
                        : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                    }`}
                    title={persona.subtitle}
                  >
                    {persona.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Executive Financial Overview KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Annual Gross Income</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {formatINR(best.grossTotalIncome)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 truncate">{input.planName}</div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Estimated Taxable Income</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {formatINR(best.roundedTaxableIncome)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Deductions claimed: {formatINR(best.totalDeductionsAndExemptions)}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Recommended Regime</div>
          <div className="flex items-center gap-2 mt-2">
            <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" />
            <span className="text-xl font-display font-semibold text-slate-900">
              {recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'}
            </span>
          </div>
          <div className="text-xs text-teal-700 font-medium mt-1.5 tabular-nums">
            {taxSavings > 0 ? `Saves ${formatINR(taxSavings)} / year` : 'Identical tax in both'}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Estimated Monthly Take-Home</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums mt-2">
            {formatINR(best.netMonthlyTakeHome)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Final tax {formatINR(best.totalTaxPayable)} · {best.effectiveTaxRate.toFixed(1)}% eff.
          </div>
        </div>
      </div>

      {/* 3. Visual Old vs New Regime Comparison Spotlight */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5 bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs flex flex-col">
          <div className="h-44 sm:h-48 w-full bg-slate-100 relative overflow-hidden">
            <img
              src="/src/assets/images/regime_comparison_3d_1798018749261.jpg"
              alt="3D balance scale comparing Old and New Tax Regimes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-teal-700">
                Tax Savings Comparison · {comparison.financialYear}
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                {taxSavings > 0
                  ? `${recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'} saves ${formatINR(taxSavings)}`
                  : 'Both regimes result in identical tax'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {recommendedRegime === 'new'
                  ? breakevenAdditionalDeduction > 0
                    ? `You would need ${formatINR(breakevenAdditionalDeduction)} in extra Old Regime deductions to beat the New Regime.`
                    : `Your taxable income qualifies for the Section 87A rebate threshold under the New Regime.`
                  : `Your deductions of ${formatINR(oldRegime.totalDeductionsAndExemptions)} outweigh the New Regime slab structure.`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <div className="text-xs text-slate-500">New Regime Tax</div>
                <div className={`text-base font-mono font-semibold tabular-nums mt-0.5 ${recommendedRegime === 'new' ? 'text-teal-700' : 'text-slate-900'}`}>
                  {formatINR(newRegime.totalTaxPayable)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Old Regime Tax</div>
                <div className={`text-base font-mono font-semibold tabular-nums mt-0.5 ${recommendedRegime === 'old' ? 'text-teal-700' : 'text-slate-900'}`}>
                  {formatINR(oldRegime.totalTaxPayable)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Old vs New Regime Breakdown</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Taxable income, slab tax, and final payable amount ({comparison.financialYear})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('optimiser')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Simulate savings →
            </button>
          </div>
          <div className="h-[270px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barGap={10}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="metric" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis tickFormatter={(v) => formatINRCompact(v)} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={62} />
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="New Regime" fill="#0f766e" radius={[5, 5, 0, 0]} maxBarSize={56} />
                <Bar dataKey="Old Regime" fill="#0f172a" radius={[5, 5, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-5 mt-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-700" />
              New Tax Regime
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-900" />
              Old Tax Regime
            </span>
          </div>
        </div>
      </div>

      {/* 4. Income Distribution Donut + Deduction Utilization Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Income Distribution</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Composition of your annual gross income sources
            </p>
          </div>
          {incomeDist.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm text-slate-500">
              Enter income details in the calculator to view your distribution.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={incomeDist}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={2}
                    >
                      {incomeDist.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatINR(Number(value))}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5 text-xs">
                {incomeDist.map((item) => {
                  const pct = best.grossTotalIncome > 0 ? (item.value / best.grossTotalIncome) * 100 : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-slate-700 truncate">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="font-mono text-slate-900 tabular-nums shrink-0">
                        {formatINRCompact(item.value)} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Deduction Utilization Summary</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Claimed amounts compared to statutory annual caps
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Update →
            </button>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deductionBars} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tickFormatter={(v) => formatINRCompact(v)} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#334155', fontSize: 12 }} axisLine={false} tickLine={false} width={76} />
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="Used" fill="#0f766e" radius={[0, 4, 4, 0]} maxBarSize={14} />
                <Bar dataKey="Cap" fill="#e2e8f0" radius={[0, 4, 4, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. Tax Liability Sensitivity Curve */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            Tax Liability Curve Across Income Levels ({comparison.financialYear})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Shows where the New and Old Tax Regimes cross over given your current deduction amounts
          </p>
        </div>
        <div className="h-[260px] w-full">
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
              {comparison.financialYear === 'FY 2025-26' ? (
                <ReferenceLine x="₹12.75L" stroke="#94a3b8" strokeDasharray="3 3" />
              ) : (
                <ReferenceLine x="₹7.75L" stroke="#94a3b8" strokeDasharray="3 3" />
              )}
              <Line type="monotone" dataKey="newTax" name="New Regime Tax" stroke="#0f766e" strokeWidth={2.25} dot={{ r: 2.5 }} />
              <Line type="monotone" dataKey="oldTax" name="Old Regime Tax" stroke="#0f172a" strokeWidth={2.25} dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6. AI Tax Advisor Spotlight + Recent Calculation History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-5 bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <img
              src="/src/assets/images/ai_advisor_avatar_3d_1798018750683.jpg"
              alt="TaxWise AI Assistant 3D avatar"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200"
            />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">TaxWise AI Assistant</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ask questions in simple English, Telugu (తెలుగు), or Hindi (हिन्दी). Powered by a verified tax-engine context pipeline so figures never drift.
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
            <div>“What is the difference between old and new tax regime?”</div>
            <div>“80C ante enti? Simple Telugu lo explain cheyyi.”</div>
            <div>“Mera tax kaise bachaye?”</div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Open TaxWise AI Chat
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="xl:col-span-7 bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <h3 className="text-base font-semibold text-slate-900">Recent Calculation History</h3>
            </div>
            {recentHistory.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          {recentHistory.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 flex-1 flex items-center justify-center">
              Your recent scenarios appear here automatically as you explore different profiles.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="text-left py-2.5 px-5">Scenario</th>
                    <th className="text-right py-2.5 px-4">Income</th>
                    <th className="text-left py-2.5 px-4">Optimal</th>
                    <th className="text-right py-2.5 px-5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentHistory.slice(0, 5).map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-5">
                        <div className="font-medium text-slate-900 text-xs truncate max-w-[180px]">
                          {entry.planName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {entry.financialYear}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {formatINRCompact(entry.grossTotalIncome)}
                      </td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        <span className="font-medium text-teal-700">
                          {entry.recommendedRegime === 'new' ? 'New' : 'Old'}
                        </span>
                        <span className="text-slate-400"> · </span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {formatINRCompact(entry.recommendedRegime === 'new' ? entry.newRegimeTax : entry.oldRegimeTax)}
                        </span>
                      </td>
                      <td className="py-2.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onRestoreHistory(entry)}
                          className="text-xs font-medium text-teal-700 hover:text-teal-800"
                        >
                          Restore
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
