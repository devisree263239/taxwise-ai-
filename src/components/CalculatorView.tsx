import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  formatINR,
  getEmployerNpsCap,
  getHealthInsuranceCaps,
  STATUTORY_LIMITS,
  DEFAULT_TAX_INPUT,
  type AgeCategory,
  type CityType,
  type EmploymentSector,
  type Regime,
  type TaxComparison,
  type TaxInput,
} from '../lib/taxEngine';

interface CalculatorViewProps {
  input: TaxInput;
  comparison: TaxComparison;
  onChange: (next: TaxInput) => void;
}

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
          className="w-full pl-7 pr-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700 transition-colors"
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
          {overCap ? `Amount exceeds statutory cap; deduction is capped at ${formatINR(cap!)}. ` : ''}
          {hint}
        </p>
      )}
    </div>
  );
}

export function CalculatorView({ input, comparison, onChange }: CalculatorViewProps) {
  const [slabTab, setSlabTab] = useState<Regime>(comparison.recommendedRegime);

  const update = <K extends keyof TaxInput>(key: K, value: TaxInput[K]) => {
    onChange({ ...input, [key]: value });
  };

  const employerNpsCapNew = getEmployerNpsCap(input, 'new');
  const employerNpsCapOld = getEmployerNpsCap(input, 'old');
  const { selfCap, parentsCap } = getHealthInsuranceCaps(input);
  const activeResult = slabTab === 'new' ? comparison.newRegime : comparison.oldRegime;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Income &amp; Deduction Calculator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Enter annual INR figures for FY 2025–26. Both regimes recalculate instantaneously.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_TAX_INPUT })}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset sample data
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Inputs (8 cols) */}
        <div className="xl:col-span-8 space-y-6">
          {/* 1. Profile & Plan Name */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Taxpayer Profile</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Determines basic exemption slabs, standard deduction, HRA percentage, and 80CCD(2) cap
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="planName" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Plan Name
                </label>
                <input
                  id="planName"
                  type="text"
                  maxLength={120}
                  value={input.planName}
                  onChange={(e) => update('planName', e.target.value)}
                  placeholder="e.g. FY 2025-26 Base Salary Plan"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                />
              </div>

              <div>
                <label htmlFor="ageCategory" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Age Category
                </label>
                <select
                  id="ageCategory"
                  value={input.ageCategory}
                  onChange={(e) => update('ageCategory', e.target.value as AgeCategory)}
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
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
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                >
                  <option value="private">Private Sector (10% Old / 14% New 80CCD(2))</option>
                  <option value="government">Government Sector (14% both regimes)</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-2.5 px-3.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <div>
                  <div className="text-sm font-medium text-slate-800">Salaried or Pensioner</div>
                  <div className="text-xs text-slate-500">Enables ₹75k New / ₹50k Old Std Deduction</div>
                </div>
                <input
                  type="checkbox"
                  checked={input.isSalaried}
                  onChange={(e) => update('isSalaried', e.target.checked)}
                  className="w-4 h-4 accent-teal-700 rounded"
                  aria-label="Salaried or Pensioner"
                />
              </div>

              <div className="flex items-center justify-between py-2.5 px-3.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <div>
                  <div className="text-sm font-medium text-slate-800">City Classification (HRA)</div>
                  <div className="text-xs text-slate-500">Delhi, Mumbai, Kolkata, Chennai = 50%</div>
                </div>
                <select
                  value={input.cityType}
                  onChange={(e) => update('cityType', e.target.value as CityType)}
                  className="text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md px-2 py-1"
                  aria-label="City Type"
                >
                  <option value="metro">Metro (50%)</option>
                  <option value="non_metro">Non-Metro (40%)</option>
                </select>
              </div>
            </div>
          </section>

          {/* 2. Income Sources */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Annual Income Sources</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Break out Basic Salary and HRA accurately for NPS &amp; HRA exemption rules
                </p>
              </div>
              <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                Total {formatINR(comparison.newRegime.grossTotalIncome)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MoneyField
                id="basicSalary"
                label="Basic Salary / Annual Pension"
                value={input.basicSalary}
                onChange={(v) => update('basicSalary', v)}
                hint="Used to calculate HRA & Sec 80CCD(2) limits"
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
                label="Net Rental Income (after 30% Std Ded.)"
                value={input.rentalIncomeNet}
                onChange={(v) => update('rentalIncomeNet', v)}
              />
              <MoneyField
                id="businessIncome"
                label="Business / Freelance Profit"
                value={input.businessIncome}
                onChange={(v) => update('businessIncome', v)}
              />
              <MoneyField
                id="otherTaxableIncome"
                label="Other Slab-Rate Income"
                value={input.otherTaxableIncome}
                onChange={(v) => update('otherTaxableIncome', v)}
                hint="Exclude special-rate LTCG/STCG u/s 112A/111A"
              />
            </div>
          </section>

          {/* 3. HRA Exemption Calculator */}
          {input.isSalaried && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    HRA Exemption u/s 10(13A) (Old Regime)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Exempt amount is the minimum of the three statutory rules below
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

          {/* 4. Deductions & Chapter VI-A */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Deductions &amp; Tax-Saving Investments</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Section 80CCD(2) applies to both regimes. All other Chapter VI-A deductions apply to Old Regime only.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 whitespace-nowrap">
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
                hint="Self-occupied property interest cap"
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
                hint="No upper statutory limit (up to 8 years)"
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

        {/* Right Sticky Live Summary & Slab Math (4 cols) */}
        <div className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="text-xs font-medium text-slate-500">Live Regime Verdict</div>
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
                <span className="text-slate-600">Optimal Choice</span>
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
                  <span className="text-slate-600">Old Regime Breakeven</span>
                  <span className="font-mono font-medium text-amber-700 tabular-nums">
                    +{formatINR(comparison.breakevenAdditionalDeduction)} ded.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Slab-by-Slab Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Slab-by-Slab Math</h3>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setSlabTab('new')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    slabTab === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  New
                </button>
                <button
                  type="button"
                  onClick={() => setSlabTab('old')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    slabTab === 'old' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Old
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-500 flex justify-between pb-2 border-b border-slate-100">
              <span>Taxable Income (u/s 288A)</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {formatINR(activeResult.roundedTaxableIncome)}
              </span>
            </div>

            <div className="space-y-2">
              {activeResult.slabBreakdown.map((row) => (
                <div key={row.rangeLabel} className="flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-700">{row.rangeLabel}</span>
                    <span className="text-slate-400 ml-1.5 font-mono">
                      ({Math.round(row.rate * 100)}%)
                    </span>
                  </div>
                  <span className="font-mono text-slate-900 tabular-nums shrink-0">
                    {formatINR(row.tax)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Slab Tax Total</span>
                <span className="font-mono tabular-nums">{formatINR(activeResult.baseTax)}</span>
              </div>
              {activeResult.rebate87A > 0 && (
                <div className="flex justify-between text-teal-700">
                  <span>Rebate u/s 87A</span>
                  <span className="font-mono tabular-nums">−{formatINR(activeResult.rebate87A)}</span>
                </div>
              )}
              {activeResult.marginalRelief87A > 0 && (
                <div className="flex justify-between text-teal-700">
                  <span>Marginal Relief (87A)</span>
                  <span className="font-mono tabular-nums">−{formatINR(activeResult.marginalRelief87A)}</span>
                </div>
              )}
              {activeResult.surcharge > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Surcharge ({Math.round(activeResult.surchargeRate * 100)}%)</span>
                  <span className="font-mono tabular-nums">
                    {formatINR(activeResult.surcharge - activeResult.surchargeMarginalRelief)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Health &amp; Ed. Cess (4%)</span>
                <span className="font-mono tabular-nums">{formatINR(activeResult.healthAndEducationCess)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-slate-900 pt-2 border-t border-slate-200">
                <span>Final Tax Payable</span>
                <span className="font-mono tabular-nums">{formatINR(activeResult.totalTaxPayable)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
