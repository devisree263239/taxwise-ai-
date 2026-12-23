import { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Check, ArrowRight, RotateCcw } from 'lucide-react';
import {
  analyzeDeductionOpportunities,
  compareTaxRegimes,
  formatINR,
  formatINRCompact,
  getEmployerNpsCap,
  getHealthInsuranceCaps,
  STATUTORY_LIMITS,
  type TaxComparison,
  type TaxInput,
} from '../lib/taxEngine';

interface OptimiserViewProps {
  input: TaxInput;
  comparison: TaxComparison;
  onApply: (next: TaxInput) => void;
  onOpenAdvisor: () => void;
}

export function OptimiserView({ input, comparison, onApply, onOpenAdvisor }: OptimiserViewProps) {
  const [simDelta, setSimDelta] = useState({
    sec80C: input.sec80C,
    sec80CCD1B: input.sec80CCD1B,
    sec80CCD2: input.sec80CCD2,
    sec80DSelf: input.sec80DSelf,
    sec80DParents: input.sec80DParents,
    sec24bHomeLoanInterest: input.sec24bHomeLoanInterest,
  });
  const [appliedFlash, setAppliedFlash] = useState(false);

  useEffect(() => {
    setSimDelta({
      sec80C: input.sec80C,
      sec80CCD1B: input.sec80CCD1B,
      sec80CCD2: input.sec80CCD2,
      sec80DSelf: input.sec80DSelf,
      sec80DParents: input.sec80DParents,
      sec24bHomeLoanInterest: input.sec24bHomeLoanInterest,
    });
  }, [
    input.sec80C,
    input.sec80CCD1B,
    input.sec80CCD2,
    input.sec80DSelf,
    input.sec80DParents,
    input.sec24bHomeLoanInterest,
  ]);

  const employerNpsCapNew = getEmployerNpsCap(input, 'new');
  const { selfCap, parentsCap } = getHealthInsuranceCaps(input);

  const opportunities = useMemo(() => analyzeDeductionOpportunities(input), [input]);

  const simulatedInput: TaxInput = useMemo(
    () => ({
      ...input,
      sec80C: simDelta.sec80C,
      sec80CCD1B: simDelta.sec80CCD1B,
      sec80CCD2: simDelta.sec80CCD2,
      sec80DSelf: simDelta.sec80DSelf,
      sec80DParents: simDelta.sec80DParents,
      sec24bHomeLoanInterest: simDelta.sec24bHomeLoanInterest,
    }),
    [input, simDelta]
  );

  const simComparison = useMemo(() => compareTaxRegimes(simulatedInput), [simulatedInput]);

  const currentBestTax = Math.min(comparison.newRegime.totalTaxPayable, comparison.oldRegime.totalTaxPayable);
  const simBestTax = Math.min(simComparison.newRegime.totalTaxPayable, simComparison.oldRegime.totalTaxPayable);
  const incrementalSaving = currentBestTax - simBestTax;
  const regimeFlipped = simComparison.recommendedRegime !== comparison.recommendedRegime;

  const chartData = [
    {
      label: 'Current Plan',
      'New Regime': comparison.newRegime.totalTaxPayable,
      'Old Regime': comparison.oldRegime.totalTaxPayable,
    },
    {
      label: 'Simulated Plan',
      'New Regime': simComparison.newRegime.totalTaxPayable,
      'Old Regime': simComparison.oldRegime.totalTaxPayable,
    },
  ];

  const handleMaxOutRecommended = () => {
    setSimDelta({
      sec80C: STATUTORY_LIMITS.sec80C,
      sec80CCD1B: STATUTORY_LIMITS.sec80CCD1B,
      sec80CCD2: employerNpsCapNew,
      sec80DSelf: selfCap,
      sec80DParents: parentsCap,
      sec24bHomeLoanInterest: simDelta.sec24bHomeLoanInterest,
    });
  };

  const handleResetSim = () => {
    setSimDelta({
      sec80C: input.sec80C,
      sec80CCD1B: input.sec80CCD1B,
      sec80CCD2: input.sec80CCD2,
      sec80DSelf: input.sec80DSelf,
      sec80DParents: input.sec80DParents,
      sec24bHomeLoanInterest: input.sec24bHomeLoanInterest,
    });
  };

  const handleApplyToCalculator = () => {
    onApply(simulatedInput);
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 2000);
  };

  const sliders: Array<{
    key: keyof typeof simDelta;
    label: string;
    note: string;
    max: number;
    step: number;
  }> = [
    {
      key: 'sec80CCD2',
      label: 'Sec 80CCD(2) — Employer NPS',
      note: 'Eligible in both New & Old Regimes',
      max: Math.max(employerNpsCapNew, 1000),
      step: 5000,
    },
    {
      key: 'sec80C',
      label: 'Sec 80C Investments (ELSS/PPF/EPF)',
      note: 'Old Regime only · Cap ₹1,50,000',
      max: STATUTORY_LIMITS.sec80C,
      step: 5000,
    },
    {
      key: 'sec80CCD1B',
      label: 'Sec 80CCD(1B) — Additional Self NPS',
      note: 'Old Regime only · Cap ₹50,000',
      max: STATUTORY_LIMITS.sec80CCD1B,
      step: 5000,
    },
    {
      key: 'sec80DSelf',
      label: 'Sec 80D — Self & Family Health Cover',
      note: `Old Regime only · Cap ${formatINR(selfCap)}`,
      max: selfCap,
      step: 2500,
    },
    {
      key: 'sec80DParents',
      label: 'Sec 80D — Parents Health Cover',
      note: `Old Regime only · Cap ${formatINR(parentsCap)}`,
      max: parentsCap,
      step: 2500,
    },
    {
      key: 'sec24bHomeLoanInterest',
      label: 'Sec 24(b) — Home Loan Interest',
      note: 'Old Regime only · Cap ₹2,00,000',
      max: STATUTORY_LIMITS.sec24bSelfOccupied,
      step: 10000,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Deduction Optimiser
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Evaluate unused statutory headroom, simulate investments, and test whether switching regimes saves more.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAdvisor}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          Get AI Explanation
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* What-If Simulator Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Interactive What-If Simulator</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust planned FY 2025–26 contributions to preview live tax savings
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMaxOutRecommended}
                className="px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap"
              >
                Max out caps
              </button>
              <button
                type="button"
                onClick={handleResetSim}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {sliders.map((s) => (
              <div key={s.key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-slate-800">{s.label}</div>
                    <div className="text-xs text-slate-500">{s.note}</div>
                  </div>
                  <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatINR(simDelta[s.key])}
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={s.max}
                  step={s.step}
                  value={Math.min(simDelta[s.key], s.max)}
                  onChange={(e) => setSimDelta((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))}
                  disabled={s.key === 'sec80CCD2' && !input.isSalaried}
                  className="w-full cursor-pointer disabled:opacity-40"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Simulation Outcome Panel */}
        <div className="xl:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Simulated Impact</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-xs text-slate-500">Current Best Tax</div>
                <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
                  {formatINR(currentBestTax)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {comparison.recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'}
                </div>
              </div>
              <div className="p-3.5 bg-teal-50/70 rounded-lg border border-teal-200">
                <div className="text-xs text-teal-800">Simulated Best Tax</div>
                <div className="text-lg font-mono font-semibold text-teal-900 tabular-nums mt-1">
                  {formatINR(simBestTax)}
                </div>
                <div className="text-xs text-teal-700 mt-0.5">
                  {simComparison.recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'}
                </div>
              </div>
            </div>

            <div className="text-sm text-slate-700 leading-relaxed pt-1">
              {incrementalSaving > 0 ? (
                <span>
                  This scenario lowers your minimum annual tax by{' '}
                  <strong className="font-mono text-teal-700 tabular-nums">
                    {formatINR(incrementalSaving)}
                  </strong>
                  {regimeFlipped
                    ? ` and flips the optimal choice to the ${simComparison.recommendedRegime === 'new' ? 'New' : 'Old'} Tax Regime.`
                    : '.'}
                </span>
              ) : incrementalSaving < 0 ? (
                <span>
                  This scenario increases your minimum tax by{' '}
                  <strong className="font-mono text-amber-700 tabular-nums">
                    {formatINR(Math.abs(incrementalSaving))}
                  </strong>
                  .
                </span>
              ) : (
                <span>
                  No additional tax reduction on the currently winning regime. Try adjusting Section 80CCD(2) to save even under the New Regime.
                </span>
              )}
            </div>

            <div className="h-[190px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                  <YAxis tickFormatter={(v) => formatINRCompact(v)} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={58} />
                  <Tooltip formatter={(value) => formatINR(Number(value))} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Bar dataKey="New Regime" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  <Bar dataKey="Old Regime" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <button
              type="button"
              onClick={handleApplyToCalculator}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              {appliedFlash ? (
                <>
                  <Check className="w-4 h-4" />
                  Applied to Calculator
                </>
              ) : (
                'Apply Simulated Plan to Calculator'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Deduction Gap & ROI Evaluation Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Unused Headroom &amp; Tax Efficiency Matrix
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ranks deduction opportunities by statutory headroom and estimated tax saved per ₹1 invested
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="text-left py-3 px-6">Section</th>
                <th className="text-left py-3 px-4">Eligibility</th>
                <th className="text-right py-3 px-4">Used / Cap</th>
                <th className="text-right py-3 px-4">Unused Headroom</th>
                <th className="text-right py-3 px-4">New Regime Saving</th>
                <th className="text-right py-3 px-4">Old Regime Saving</th>
                <th className="text-right py-3 px-6">Tax Saved / ₹1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {opportunities.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-6">
                    <div className="font-medium text-slate-900">{item.section}</div>
                    <div className="text-xs text-slate-500 mt-0.5 max-w-xs">{item.lockInOrNote}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {item.regimesAllowed}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                    {formatINR(item.currentAmount)} / {item.statutoryCap ? formatINR(item.statutoryCap) : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.unusedHeadroom > 0 ? formatINR(item.unusedHeadroom) : 'Fully used'}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                      item.estimatedNewTaxSaving > 0 ? 'text-teal-700 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {item.estimatedNewTaxSaving > 0 ? formatINR(item.estimatedNewTaxSaving) : '—'}
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                      item.estimatedOldTaxSaving > 0 ? 'text-slate-900 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {item.estimatedOldTaxSaving > 0 ? formatINR(item.estimatedOldTaxSaving) : '—'}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono tabular-nums whitespace-nowrap">
                    {item.unusedHeadroom > 0 ? (
                      <span className={item.roiPerRupee >= 0.25 ? 'text-teal-700 font-semibold' : 'text-slate-700'}>
                        ₹{item.roiPerRupee.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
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
