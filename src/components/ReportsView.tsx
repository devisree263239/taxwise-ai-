import { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Printer,
  Download,
  FileJson,
  BookmarkPlus,
  Trash2,
  FolderOpen,
  LogIn,
  Loader2,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { formatINR, type TaxComparison, type TaxInput } from '../lib/taxEngine';
import { downloadTaxCsv, downloadTaxJson } from '../lib/exportUtils';
import type { SavedTaxPlan } from '../firebase';

interface ReportsViewProps {
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  input: TaxInput;
  comparison: TaxComparison;
  savedPlans: SavedTaxPlan[];
  plansLoading: boolean;
  savingBusy: boolean;
  onSaveCurrentPlan: (planName: string) => Promise<void>;
  onLoadPlan: (plan: SavedTaxPlan) => void;
  onDeletePlan: (planId: string) => Promise<void>;
}

export function ReportsView({
  user,
  authBusy,
  onSignIn,
  input,
  comparison,
  savedPlans,
  plansLoading,
  savingBusy,
  onSaveCurrentPlan,
  onLoadPlan,
  onDeletePlan,
}: ReportsViewProps) {
  const [newPlanName, setNewPlanName] = useState(input.planName);
  const [savedToast, setSavedToast] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setNewPlanName(input.planName);
  }, [input.planName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveCurrentPlan(newPlanName.trim() || input.planName);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeletePlan(id);
    } finally {
      setDeletingId(null);
    }
  };

  const best = comparison.recommendedRegime === 'new' ? comparison.newRegime : comparison.oldRegime;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 no-print">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Saved Plans &amp; Financial Reports
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Export printable {comparison.financialYear} reports or save multiple scenarios to your Google account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF Report
          </button>
          <button
            type="button"
            onClick={() => downloadTaxCsv(input)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => downloadTaxJson(input)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Cloud Persistence Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 no-print">
        {!user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Save Scenarios to Cloud Storage
              </h2>
              <p className="text-sm text-slate-600">
                Sign in with Google to store multiple {comparison.financialYear} scenarios privately and compare them side by side across devices.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
            >
              <LogIn className="w-4 h-4" />
              {authBusy ? 'Signing in…' : 'Sign in with Google'}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-100">
              <form onSubmit={handleSave} className="flex-1 flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1 max-w-md">
                  <label htmlFor="savePlanName" className="block text-xs font-medium text-slate-600 mb-1.5">
                    Save current computation as
                  </label>
                  <input
                    id="savePlanName"
                    type="text"
                    maxLength={120}
                    required
                    value={newPlanName}
                    onChange={(e) => setNewPlanName(e.target.value)}
                    placeholder={`e.g. Post-Appraisal ${comparison.financialYear} Plan`}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingBusy}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {savingBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : savedToast ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <BookmarkPlus className="w-4 h-4" />
                  )}
                  {savedToast ? 'Saved!' : 'Save Scenario'}
                </button>
              </form>
              <div className="text-xs text-slate-500">
                Signed in as {user.email}
              </div>
            </div>

            {plansLoading ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Loading your saved tax scenarios…
              </div>
            ) : savedPlans.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                No saved scenarios yet. Name your current plan above and click Save Scenario.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                      <th className="text-left py-2.5 px-4">Scenario Name</th>
                      <th className="text-right py-2.5 px-4">Gross Income</th>
                      <th className="text-right py-2.5 px-4">New Regime Tax</th>
                      <th className="text-right py-2.5 px-4">Old Regime Tax</th>
                      <th className="text-left py-2.5 px-4">Optimal</th>
                      <th className="text-right py-2.5 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {savedPlans.map((plan) => (
                      <tr key={plan.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {plan.planName}
                          <div className="text-xs font-normal text-slate-500">{plan.financialYear}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {formatINR(plan.grossTotalIncome)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {formatINR(plan.newRegimeTax)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {formatINR(plan.oldRegimeTax)}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span className="font-medium text-teal-700">
                            {plan.recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'}
                          </span>
                          <span className="text-slate-500 block font-mono tabular-nums">
                            Saves {formatINR(plan.taxSavings)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onLoadPlan(plan)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === plan.id}
                              onClick={() => handleDelete(plan.id)}
                              aria-label={`Delete ${plan.planName}`}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md hover:bg-red-50 transition-colors disabled:opacity-40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Printable Financial Summary Sheet */}
      <article className="bg-white border border-slate-200 rounded-xl p-8 space-y-6 print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-teal-700">
              TaxWise AI Financial Report · {comparison.financialYear} ({comparison.assessmentYear})
            </div>
            <h2 className="text-xl font-semibold text-slate-900 mt-1">{input.planName}</h2>
            <p className="text-xs text-slate-500 mt-1">
              Generated {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
              {input.isSalaried ? 'Salaried / Pensioner' : 'Self-Employed'} ·{' '}
              {input.ageCategory === 'below_60'
                ? 'Individual (<60 yrs)'
                : input.ageCategory === 'senior_60_79'
                ? 'Senior Citizen (60–79 yrs)'
                : 'Super Senior (80+ yrs)'}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-slate-500">Recommended Regime</div>
            <div className="text-lg font-display font-semibold text-teal-700 mt-0.5">
              {comparison.recommendedRegime === 'new' ? 'New Tax Regime' : 'Old Tax Regime'}
            </div>
            <div className="text-xs font-mono text-slate-600 tabular-nums">
              Annual savings: {formatINR(comparison.taxSavings)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs text-slate-500">Gross Income</div>
            <div className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {formatINR(best.grossTotalIncome)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Lowest Tax Payable</div>
            <div className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {formatINR(best.totalTaxPayable)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Effective Tax Rate</div>
            <div className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {best.effectiveTaxRate.toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Monthly Take-Home</div>
            <div className="text-base font-mono font-semibold text-slate-900 tabular-nums mt-1">
              {formatINR(best.netMonthlyTakeHome)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              New Tax Regime (Sec 115BAC)
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Standard Deduction</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.newRegime.standardDeduction)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Employer NPS u/s 80CCD(2)</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.newRegime.sec80CCD2Deduction)}</span>
              </div>
              <div className="flex justify-between font-medium text-slate-900 pt-1.5 border-t border-slate-100">
                <span>Taxable Income</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.newRegime.roundedTaxableIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Slab Tax</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.newRegime.baseTax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">87A Rebate &amp; Marginal Relief</span>
                <span className="font-mono tabular-nums">
                  −{formatINR(comparison.newRegime.rebate87A + comparison.newRegime.marginalRelief87A)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Cess (4%) &amp; Surcharge</span>
                <span className="font-mono tabular-nums">
                  {formatINR(
                    comparison.newRegime.healthAndEducationCess +
                      comparison.newRegime.surcharge -
                      comparison.newRegime.surchargeMarginalRelief
                  )}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-slate-900 text-sm pt-2 border-t border-slate-200">
                <span>Final Tax Payable</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.newRegime.totalTaxPayable)}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Old Tax Regime (With Deductions)
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Standard + Prof. Tax</span>
                <span className="font-mono tabular-nums">
                  {formatINR(comparison.oldRegime.standardDeduction + comparison.oldRegime.professionalTaxDeduction)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">HRA + Sec 24(b) Home Loan</span>
                <span className="font-mono tabular-nums">
                  {formatINR(comparison.oldRegime.hraExemption + comparison.oldRegime.sec24bDeduction)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Chapter VI-A (80C/NPS/80D/etc.)</span>
                <span className="font-mono tabular-nums">
                  {formatINR(
                    comparison.oldRegime.sec80CDeduction +
                      comparison.oldRegime.sec80CCD1BDeduction +
                      comparison.oldRegime.sec80CCD2Deduction +
                      comparison.oldRegime.sec80DDeduction +
                      comparison.oldRegime.sec80EDeduction +
                      comparison.oldRegime.sec80GDeduction +
                      comparison.oldRegime.sec80TTATB +
                      comparison.oldRegime.secOtherDeduction
                  )}
                </span>
              </div>
              <div className="flex justify-between font-medium text-slate-900 pt-1.5 border-t border-slate-100">
                <span>Taxable Income</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.oldRegime.roundedTaxableIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Slab Tax</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.oldRegime.baseTax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">87A Rebate</span>
                <span className="font-mono tabular-nums">−{formatINR(comparison.oldRegime.rebate87A)}</span>
              </div>
              <div className="flex justify-between font-semibold text-slate-900 text-sm pt-2 border-t border-slate-200">
                <span>Final Tax Payable</span>
                <span className="font-mono tabular-nums">{formatINR(comparison.oldRegime.totalTaxPayable)}</span>
              </div>
            </div>
          </div>
        </div>

        {comparison.unsupportedWarnings.length > 0 && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">Special Case Notices</div>
              <ul className="list-disc pl-4 space-y-0.5">
                {comparison.unsupportedWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-500 pt-4 border-t border-slate-100 leading-relaxed">
          Disclaimer: Prepared for educational tax planning for {comparison.financialYear} ({comparison.assessmentYear}) based on applicable Income Tax Act slab rules. Excludes special-rate capital gains (Sec 111A/112/112A), virtual digital assets, and surcharge exceptions. Verify figures with Form 16/AIS and a Chartered Accountant before filing ITR.
        </p>
      </article>
    </div>
  );
}
