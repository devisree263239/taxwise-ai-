import { useState } from 'react';
import {
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  formatINR,
  getEmployerNpsCap,
  getHealthInsuranceCaps,
  STATUTORY_LIMITS,
  DEFAULT_TAX_INPUT,
  YEAR_TAX_RULES,
  type AgeCategory,
  type CityType,
  type EmploymentSector,
  type FinancialYear,
  type Regime,
  type TaxComparison,
  type TaxInput,
} from '../lib/taxEngine';
import type { NavSection } from './Sidebar';

interface CalculatorViewProps {
  input: TaxInput;
  comparison: TaxComparison;
  onChange: (next: TaxInput) => void;
  onNavigate?: (section: NavSection) => void;
}

const STEPS = [
  { id: 1, title: 'Personal & FY', short: 'Profile' },
  { id: 2, title: 'Income Details', short: 'Income' },
  { id: 3, title: 'Eligible Deductions', short: 'Deductions' },
  { id: 4, title: 'Tax Calculation', short: '12-Step Math' },
  { id: 5, title: 'Comparison & Verdict', short: 'Compare' },
];

function MoneyField({
  id,
  label,
  value,
  onChange,
  hint,
  cap,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (val: number) => void;
  hint?: string;
  cap?: number;
}) {
  const utilization = cap && cap > 0 ? Math.min(100, Math.round((value / cap) * 100)) : null;
  const overCap = cap !== undefined && cap > 0 && value > cap;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        {cap !== undefined && cap > 0 && (
          <span className={`text-xs font-mono tabular-nums ${overCap ? 'text-amber-700' : 'text-slate-500'}`}>
            Cap {formatINR(cap)}
          </span>
        )}
      </div>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono select-none">
          ₹
        </span>
        <input
          id={id}
          type="number"
          min={0}
          step={1000}
          value={value === 0 ? '' : value}
          placeholder="0"
          onChange={(e) => {
            const raw = e.target.value;
            const num = raw === '' ? 0 : Math.max(0, Math.round(Number(raw) || 0));
            onChange(num);
          }}
          className="w-full pl-7 pr-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700 transition-colors"
        />
      </div>
      {utilization !== null && (
        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-200 ${
              overCap ? 'bg-amber-600' : utilization === 100 ? 'bg-teal-700' : 'bg-teal-600/80'
            }`}
            style={{ width: `${utilization}%` }}
          />
        </div>
      )}
      {hint && (
        <p className={`text-xs ${overCap ? 'text-amber-700' : 'text-slate-500'}`}>
          {overCap ? `Exceeds statutory cap; restricted to ${formatINR(cap!)}. ` : ''}
          {hint}
        </p>
      )}
    </div>
  );
}

export function CalculatorView({ input, comparison, onChange, onNavigate }: CalculatorViewProps) {
  const [step, setStep] = useState(1);
  const [calcRegimeTab, setCalcRegimeTab] = useState<Regime>(comparison.recommendedRegime);

  const update = <K extends keyof TaxInput>(key: K, value: TaxInput[K]) => {
    onChange({ ...input, [key]: value });
  };

  const employerNpsCapNew = getEmployerNpsCap(input, 'new');
  const employerNpsCapOld = getEmployerNpsCap(input, 'old');
  const { selfCap, parentsCap } = getHealthInsuranceCaps(input);
  const activeResult = calcRegimeTab === 'new' ? comparison.newRegime : comparison.oldRegime;

  const breakdownRows = [
    { label: 'Gross Total Income', newVal: comparison.newRegime.grossTotalIncome, oldVal: comparison.oldRegime.grossTotalIncome },
    { label: 'Standard Deduction', newVal: -comparison.newRegime.standardDeduction, oldVal: -comparison.oldRegime.standardDeduction },
    { label: 'HRA Exemption u/s 10(13A)', newVal: 0, oldVal: -comparison.oldRegime.hraExemption },
    { label: 'Professional Tax u/s 16(iii)', newVal: 0, oldVal: -comparison.oldRegime.professionalTaxDeduction },
    { label: 'Home Loan Interest u/s 24(b)', newVal: 0, oldVal: -comparison.oldRegime.sec24bDeduction },
    { label: 'Section 80C Investments', newVal: 0, oldVal: -comparison.oldRegime.sec80CDeduction },
    { label: 'Section 80CCD(1B) Self NPS', newVal: 0, oldVal: -comparison.oldRegime.sec80CCD1BDeduction },
    { label: 'Section 80CCD(2) Employer NPS', newVal: -comparison.newRegime.sec80CCD2Deduction, oldVal: -comparison.oldRegime.sec80CCD2Deduction },
    { label: 'Section 80D Health Insurance', newVal: 0, oldVal: -comparison.oldRegime.sec80DDeduction },
    { label: 'Sec 80E, 80G, 80TTA/TTB & Others', newVal: 0, oldVal: -(comparison.oldRegime.sec80EDeduction + comparison.oldRegime.sec80GDeduction + comparison.oldRegime.sec80TTATB + comparison.oldRegime.secOtherDeduction) },
    { label: 'Taxable Income (u/s 288A)', newVal: comparison.newRegime.roundedTaxableIncome, oldVal: comparison.oldRegime.roundedTaxableIncome, strong: true },
    { label: 'Income Tax Before Rebate', newVal: comparison.newRegime.baseTax, oldVal: comparison.oldRegime.baseTax },
    { label: 'Rebate u/s 87A', newVal: -comparison.newRegime.rebate87A, oldVal: -comparison.oldRegime.rebate87A },
    { label: 'Surcharge', newVal: comparison.newRegime.surcharge, oldVal: comparison.oldRegime.surcharge },
    { label: 'Marginal Relief (87A + Surcharge)', newVal: -(comparison.newRegime.marginalRelief87A + comparison.newRegime.surchargeMarginalRelief), oldVal: -(comparison.oldRegime.marginalRelief87A + comparison.oldRegime.surchargeMarginalRelief) },
    { label: 'Health & Education Cess (4%)', newVal: comparison.newRegime.healthAndEducationCess, oldVal: comparison.oldRegime.healthAndEducationCess },
    { label: 'Final Tax Liability (u/s 288B)', newVal: comparison.newRegime.totalTaxPayable, oldVal: comparison.oldRegime.totalTaxPayable, highlight: true },
  ];

  return (
    <div className="space-y-6 animate-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Guided Income Tax Calculator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {comparison.financialYear} ({comparison.assessmentYear}) · Step {step} of 5: {STEPS[step - 1].title}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onChange({ ...DEFAULT_TAX_INPUT, financialYear: input.financialYear || 'FY 2025-26' });
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset sample data
        </button>
      </div>

      {/* 5-Step Progress Indicator */}
      <nav aria-label="Calculator steps" className="bg-white border border-slate-200/90 rounded-xl p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-2 rounded-lg text-left transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : isDone
                    ? 'bg-teal-50 text-teal-800 hover:bg-teal-100/80'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-teal-500 text-white'
                      : isDone
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : s.id}
                </span>
                <span className="text-[11px] sm:text-xs font-medium truncate">
                  <span className="hidden md:inline">{s.title}</span>
                  <span className="md:hidden">{s.short}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="h-1 bg-slate-100 rounded-full mt-3 overflow-hidden">
          <div
            className="h-full bg-teal-700 transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>
      </nav>

      {/* Unsupported Situation & Validation Notices */}
      {(comparison.unsupportedWarnings.length > 0 || comparison.validationIssues.some((i) => i.severity === 'error')) && (
        <div className="space-y-2">
          {comparison.unsupportedWarnings.map((w, idx) => (
            <div key={`uw-${idx}`} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{w}</span>
            </div>
          ))}
          {comparison.validationIssues
            .filter((i) => i.severity === 'error')
            .map((err, idx) => (
              <div key={`ve-${idx}`} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{err.message}</span>
              </div>
            ))}
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Step Body (8 cols) */}
        <div className="xl:col-span-8 space-y-5">
          {/* STEP 1: Personal & Financial Year */}
          {step === 1 && (
            <section className="bg-white border border-slate-200/90 rounded-xl p-6 space-y-5 shadow-xs animate-panel">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Step 1. Personal &amp; Financial Year Information
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Select the applicable financial year, age category, residency, and employment structure.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="planName" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Scenario Name
                  </label>
                  <input
                    id="planName"
                    type="text"
                    maxLength={120}
                    value={input.planName}
                    onChange={(e) => update('planName', e.target.value)}
                    placeholder="e.g. FY 2025-26 Base Salary Plan"
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                  />
                </div>

                <div>
                  <label htmlFor="financialYear" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Financial Year (Assessment Year)
                  </label>
                  <select
                    id="financialYear"
                    value={input.financialYear || 'FY 2025-26'}
                    onChange={(e) => update('financialYear', e.target.value as FinancialYear)}
                    className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                  >
                    <option value="FY 2025-26">{YEAR_TAX_RULES['FY 2025-26'].label}</option>
                    <option value="FY 2024-25">{YEAR_TAX_RULES['FY 2024-25'].label}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ageCategory" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Age Category
                  </label>
                  <select
                    id="ageCategory"
                    value={input.ageCategory}
                    onChange={(e) => update('ageCategory', e.target.value as AgeCategory)}
                    className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                  >
                    <option value="below_60">Below 60 years</option>
                    <option value="senior_60_79">Senior Citizen (60–79 years)</option>
                    <option value="super_senior_80_plus">Super Senior (80+ years)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="employmentSector" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Employment Sector
                  </label>
                  <select
                    id="employmentSector"
                    value={input.employmentSector}
                    onChange={(e) => update('employmentSector', e.target.value as EmploymentSector)}
                    className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                  >
                    <option value="private">Private Sector (10% Old / 14% New 80CCD(2))</option>
                    <option value="government">Government Sector (14% both regimes)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cityType" className="block text-sm font-medium text-slate-800 mb-1.5">
                    City Classification (for HRA)
                  </label>
                  <select
                    id="cityType"
                    value={input.cityType}
                    onChange={(e) => update('cityType', e.target.value as CityType)}
                    className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                  >
                    <option value="metro">Metro — Delhi, Mumbai, Kolkata, Chennai (50%)</option>
                    <option value="non_metro">Non-Metro City (40%)</option>
                  </select>
                </div>

                <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-slate-800">Salaried or Pensioner</div>
                    <div className="text-xs text-slate-500">Enables ₹75k New / ₹50k Old Std. Deduction</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={input.isSalaried}
                    onChange={(e) => update('isSalaried', e.target.checked)}
                    className="w-4 h-4 accent-teal-700 rounded"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-slate-800">Resident Indian Taxpayer</div>
                    <div className="text-xs text-slate-500">Uncheck if NRI (no Sec 87A rebate)</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={input.isResident !== false}
                    onChange={(e) => update('isResident', e.target.checked)}
                    className="w-4 h-4 accent-teal-700 rounded"
                  />
                </label>

                <label className="sm:col-span-2 flex items-center justify-between p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium text-slate-800">
                      Do you also have special-rate income? (Equity Capital Gains / Crypto / Gaming)
                    </div>
                    <div className="text-xs text-slate-500">
                      Shows a clear reminder that STCG 111A, LTCG 112A, and VDA 115BBH are taxed separately
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(input.hasSpecialRateIncome)}
                    onChange={(e) => update('hasSpecialRateIncome', e.target.checked)}
                    className="w-4 h-4 accent-teal-700 rounded shrink-0 ml-3"
                  />
                </label>
              </div>
            </section>
          )}

          {/* STEP 2: Income Details */}
          {step === 2 && (
            <section className="bg-white border border-slate-200/90 rounded-xl p-6 space-y-5 shadow-xs animate-panel">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Step 2. Annual Income Details</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Separate Basic Salary and HRA accurately for NPS and HRA exemption caps
                  </p>
                </div>
                <div className="text-sm font-mono font-semibold text-teal-700 tabular-nums whitespace-nowrap">
                  Total {formatINR(comparison.newRegime.grossTotalIncome)}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MoneyField
                  id="basicSalary"
                  label="Basic Salary / Annual Pension"
                  value={input.basicSalary}
                  onChange={(v) => update('basicSalary', v)}
                  hint="Base for HRA and Sec 80CCD(2) percentage limits"
                />
                <MoneyField
                  id="hraReceived"
                  label="HRA Received"
                  value={input.hraReceived}
                  onChange={(v) => update('hraReceived', v)}
                />
                <MoneyField
                  id="specialAllowances"
                  label="Special Allowances & Bonus"
                  value={input.specialAllowances}
                  onChange={(v) => update('specialAllowances', v)}
                />
                <MoneyField
                  id="savingsInterest"
                  label="Savings Account Interest"
                  value={input.savingsInterest}
                  onChange={(v) => update('savingsInterest', v)}
                  hint="Eligible for Sec 80TTA / 80TTB under Old Regime"
                />
                <MoneyField
                  id="fdOtherInterest"
                  label="Fixed Deposit / Other Interest"
                  value={input.fdOtherInterest}
                  onChange={(v) => update('fdOtherInterest', v)}
                />
                <MoneyField
                  id="rentalIncomeNet"
                  label="Net Rental Income (after 30% Std. Ded.)"
                  value={input.rentalIncomeNet}
                  onChange={(v) => update('rentalIncomeNet', v)}
                />
                <MoneyField
                  id="businessIncome"
                  label="Business / Freelance Net Profit"
                  value={input.businessIncome}
                  onChange={(v) => update('businessIncome', v)}
                />
                <MoneyField
                  id="otherTaxableIncome"
                  label="Other Slab-Rate Taxable Income"
                  value={input.otherTaxableIncome}
                  onChange={(v) => update('otherTaxableIncome', v)}
                  hint="Exclude special-rate capital gains or crypto"
                />
              </div>
            </section>
          )}

          {/* STEP 3: Eligible Deductions */}
          {step === 3 && (
            <div className="space-y-5 animate-panel">
              {input.isSalaried && (
                <section className="bg-white border border-slate-200/90 rounded-xl p-6 space-y-4 shadow-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        HRA Exemption u/s 10(13A) (Old Regime)
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Minimum of Actual HRA, Rent − 10% of Basic, and {input.cityType === 'metro' ? '50%' : '40%'} of Basic
                      </p>
                    </div>
                    <div className="text-sm font-mono font-semibold text-teal-700 tabular-nums whitespace-nowrap">
                      Exempt {formatINR(comparison.hraDetails.eligibleExemption)}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <MoneyField
                      id="annualRentPaid"
                      label="Actual Annual Rent Paid"
                      value={input.annualRentPaid}
                      onChange={(v) => update('annualRentPaid', v)}
                    />
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                        <div className="text-slate-500">Actual HRA</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-1">
                          {formatINR(comparison.hraDetails.actualHra)}
                        </div>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                        <div className="text-slate-500">Rent − 10%</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-1">
                          {formatINR(comparison.hraDetails.rentMinusTenPercentBasic)}
                        </div>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                        <div className="text-slate-500">{input.cityType === 'metro' ? '50%' : '40%'} Basic</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums mt-1">
                          {formatINR(comparison.hraDetails.cityPercentLimit)}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              <section className="bg-white border border-slate-200/90 rounded-xl p-6 space-y-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Step 3. Eligible Deductions</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Section 80CCD(2) works in BOTH regimes. Other deductions apply to Old Regime only.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 whitespace-nowrap cursor-pointer">
                    <input
                      type="checkbox"
                      checked={input.parentsAreSenior}
                      onChange={(e) => update('parentsAreSenior', e.target.checked)}
                      className="accent-teal-700"
                    />
                    Parents aged 60+
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <MoneyField
                    id="sec80CCD2"
                    label="Sec 80CCD(2) — Employer NPS (Both Regimes)"
                    value={input.sec80CCD2}
                    onChange={(v) => update('sec80CCD2', v)}
                    cap={employerNpsCapNew}
                    hint={`Old Regime cap: ${formatINR(employerNpsCapOld)}`}
                  />
                  <MoneyField
                    id="sec80C"
                    label="Sec 80C (EPF, PPF, ELSS, LIC, Tuition)"
                    value={input.sec80C}
                    onChange={(v) => update('sec80C', v)}
                    cap={STATUTORY_LIMITS.sec80C}
                  />
                  <MoneyField
                    id="sec80CCD1B"
                    label="Sec 80CCD(1B) — Additional Self NPS"
                    value={input.sec80CCD1B}
                    onChange={(v) => update('sec80CCD1B', v)}
                    cap={STATUTORY_LIMITS.sec80CCD1B}
                  />
                  <MoneyField
                    id="sec24b"
                    label="Sec 24(b) — Home Loan Interest"
                    value={input.sec24bHomeLoanInterest}
                    onChange={(v) => update('sec24bHomeLoanInterest', v)}
                    cap={STATUTORY_LIMITS.sec24bSelfOccupied}
                    hint="Self-occupied property cap"
                  />
                  <MoneyField
                    id="sec80DSelf"
                    label="Sec 80D — Self & Family Health Cover"
                    value={input.sec80DSelf}
                    onChange={(v) => update('sec80DSelf', v)}
                    cap={selfCap}
                  />
                  <MoneyField
                    id="sec80DParents"
                    label="Sec 80D — Parents Health Cover"
                    value={input.sec80DParents}
                    onChange={(v) => update('sec80DParents', v)}
                    cap={parentsCap}
                  />
                  <MoneyField
                    id="professionalTax"
                    label="Professional Tax u/s 16(iii)"
                    value={input.professionalTax}
                    onChange={(v) => update('professionalTax', v)}
                    cap={STATUTORY_LIMITS.professionalTaxMax}
                  />
                  <MoneyField
                    id="sec80E"
                    label="Sec 80E — Education Loan Interest"
                    value={input.sec80EEducationLoan}
                    onChange={(v) => update('sec80EEducationLoan', v)}
                    hint="No upper cap (up to 8 yrs)"
                  />
                  <MoneyField
                    id="sec80G"
                    label="Sec 80G — Eligible Donations"
                    value={input.sec80GDonations}
                    onChange={(v) => update('sec80GDonations', v)}
                  />
                  <MoneyField
                    id="secOther"
                    label="Other Eligible Deductions (80DDB/80EEA)"
                    value={input.secOtherDeductions}
                    onChange={(v) => update('secOtherDeductions', v)}
                  />
                </div>
              </section>
            </div>
          )}

          {/* STEP 4: Full 12-Step Calculation Breakdown */}
          {step === 4 && (
            <section className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs animate-panel">
              <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Step 4. Deterministic 12-Step Tax Calculation
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Every figure is calculated deterministically for {comparison.financialYear} ({comparison.assessmentYear})
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setCalcRegimeTab('new')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      calcRegimeTab === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    New Regime
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcRegimeTab('old')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      calcRegimeTab === 'old' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Old Regime
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {activeResult.calculationSteps.map((st) => (
                  <div
                    key={st.stepNumber}
                    className={`px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      st.stepNumber === 12 ? 'bg-teal-50/70' : st.stepNumber === 5 ? 'bg-slate-50/80' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                        {st.stepNumber}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{st.label}</div>
                        <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{st.explanation}</div>
                      </div>
                    </div>
                    <div
                      className={`text-sm font-mono font-semibold tabular-nums shrink-0 pl-9 sm:pl-4 ${
                        st.stepNumber === 12 ? 'text-teal-800 text-base' : 'text-slate-900'
                      }`}
                    >
                      {st.displayValue}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* STEP 5: Detailed Comparison & Explanation */}
          {step === 5 && (
            <div className="space-y-5 animate-panel">
              <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-12 items-stretch">
                <div className="md:col-span-5 bg-slate-100">
                  <img
                    src="/src/assets/images/tax_savings_shield_3d_1798018750443.jpg"
                    alt="3D emerald-teal shield representing tax savings protection"
                    referrerPolicy="no-referrer"
                    className="w-full h-full min-h-[180px] object-cover"
                  />
                </div>
                <div className="md:col-span-7 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Recommended for {comparison.financialYear}
                    </div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      {comparison.recommendedRegime === 'new' ? 'New Tax Regime' : 'Old Tax Regime'} saves{' '}
                      {formatINR(comparison.taxSavings)}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {comparison.recommendedRegime === 'new'
                        ? comparison.breakevenAdditionalDeduction > 0
                          ? `You would need ${formatINR(comparison.breakevenAdditionalDeduction)} in additional deductions under the Old Regime to match the New Regime.`
                          : 'The New Regime offers lower slabs and the Section 87A rebate with minimal paperwork.'
                        : `Your eligible exemptions and deductions of ${formatINR(comparison.oldRegime.totalDeductionsAndExemptions)} save more than the New Regime slab cuts.`}
                    </p>
                  </div>
                  {onNavigate && (
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => onNavigate('optimiser')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
                      >
                        Optimise Further
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('advisor')}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                      >
                        Ask AI in Telugu / Hindi / English
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900">
                    Side-by-Side Comparison Ledger ({comparison.financialYear})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                        <th className="text-left py-3 px-6">Component</th>
                        <th className="text-right py-3 px-6">New Regime</th>
                        <th className="text-right py-3 px-6">Old Regime</th>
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
                          <td className={`py-2.5 px-6 text-right font-mono tabular-nums ${row.highlight && comparison.recommendedRegime === 'new' ? 'text-teal-700' : ''}`}>
                            {row.newVal < 0 ? `−${formatINR(Math.abs(row.newVal))}` : formatINR(row.newVal)}
                          </td>
                          <td className={`py-2.5 px-6 text-right font-mono tabular-nums ${row.highlight && comparison.recommendedRegime === 'old' ? 'text-teal-700' : ''}`}>
                            {row.oldVal < 0 ? `−${formatINR(Math.abs(row.oldVal))}` : formatINR(row.oldVal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
              >
                Next: {STEPS[step].title}
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate?.('reports')}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
              >
                Save &amp; Download Report
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Sticky Live Summary & Slab Explorer (4 cols) */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-4">
            <div className="text-xs font-medium text-slate-500">
              Live Verdict · {comparison.financialYear}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`p-3 rounded-lg border ${
                  comparison.recommendedRegime === 'new'
                    ? 'border-teal-700 bg-teal-50/60'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="text-xs text-slate-600">New Regime</div>
                <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
                  {formatINR(comparison.newRegime.totalTaxPayable)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {comparison.newRegime.effectiveTaxRate.toFixed(1)}% eff.
                </div>
              </div>

              <div
                className={`p-3 rounded-lg border ${
                  comparison.recommendedRegime === 'old'
                    ? 'border-teal-700 bg-teal-50/60'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="text-xs text-slate-600">Old Regime</div>
                <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
                  {formatINR(comparison.oldRegime.totalTaxPayable)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {comparison.oldRegime.effectiveTaxRate.toFixed(1)}% eff.
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Optimal Regime</span>
                <span className="font-semibold text-teal-700">
                  {comparison.recommendedRegime === 'new' ? 'New Regime' : 'Old Regime'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Annual Savings</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(comparison.taxSavings)}
                </span>
              </div>
              {comparison.recommendedRegime === 'new' && comparison.breakevenAdditionalDeduction > 0 && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Old Breakeven</span>
                  <span className="font-mono font-medium text-amber-700 tabular-nums">
                    +{formatINR(comparison.breakevenAdditionalDeduction)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Slab-by-Slab Math</h3>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setCalcRegimeTab('new')}
                  className={`px-2.5 py-1 text-xs font-medium rounded ${
                    calcRegimeTab === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  New
                </button>
                <button
                  type="button"
                  onClick={() => setCalcRegimeTab('old')}
                  className={`px-2.5 py-1 text-xs font-medium rounded ${
                    calcRegimeTab === 'old' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Old
                </button>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              {activeResult.slabBreakdown.map((row) => (
                <div key={row.rangeLabel} className="flex items-center justify-between gap-2">
                  <span className="text-slate-700">
                    {row.rangeLabel}{' '}
                    <span className="text-slate-400 font-mono">({Math.round(row.rate * 100)}%)</span>
                  </span>
                  <span className="font-mono text-slate-900 tabular-nums shrink-0">
                    {formatINR(row.tax)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
