export type AgeCategory = 'below_60' | 'senior_60_79' | 'super_senior_80_plus';
export type EmploymentSector = 'private' | 'government';
export type CityType = 'metro' | 'non_metro';
export type Regime = 'new' | 'old';
export type FinancialYear = 'FY 2025-26' | 'FY 2024-25';

export interface TaxInput {
  planName: string;
  financialYear?: FinancialYear;
  ageCategory: AgeCategory;
  isSalaried: boolean;
  employmentSector: EmploymentSector;
  cityType: CityType;
  isResident?: boolean;
  hasSpecialRateIncome?: boolean;

  // Income Sources (Annual INR)
  basicSalary: number;
  hraReceived: number;
  specialAllowances: number; // Other taxable salary allowances/bonus
  savingsInterest: number;
  fdOtherInterest: number;
  rentalIncomeNet: number; // Net Annual Value after 30% standard deduction
  businessIncome: number;
  otherTaxableIncome: number;

  // Rent for HRA exemption
  annualRentPaid: number;

  // Deductions (Annual INR)
  professionalTax: number; // Sec 16(iii), max 2,500 (Old)
  sec80C: number; // Cap 1,50,000 (Old)
  sec80CCD1B: number; // Cap 50,000 (Old)
  sec80CCD2: number; // Employer NPS — allowed in both regimes
  sec80DSelf: number; // Self/family health insurance (cap 25k / 50k senior)
  sec80DParents: number; // Parents health insurance (cap 25k / 50k senior)
  parentsAreSenior: boolean;
  sec24bHomeLoanInterest: number; // Self-occupied cap 2,00,000 (Old)
  sec80EEducationLoan: number; // No statutory cap (Old)
  sec80GDonations: number; // Qualifying donation deduction (Old)
  secOtherDeductions: number; // 80EE/80EEA/80DDB/etc. (Old)
}

export interface SlabBreakdownRow {
  rangeLabel: string;
  min: number;
  max: number | null;
  rate: number;
  taxableAmount: number;
  tax: number;
}

export interface CalculationStep {
  stepNumber: number;
  label: string;
  amount: number;
  displayValue: string;
  explanation: string;
}

export interface InputValidationIssue {
  field: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface YearTaxRuleSet {
  financialYear: FinancialYear;
  assessmentYear: string;
  label: string;
  standardDeductionNew: number;
  standardDeductionOld: number;
  rebate87ANewLimit: number;
  rebate87ANewMax: number;
  rebate87AOldLimit: number;
  rebate87AOldMax: number;
  newSlabs: Array<{ min: number; max: number | null; rate: number; label: string }>;
  effectiveTaxFreeSalariedNew: number;
  notes: string;
}

export interface RegimeResult {
  financialYear: FinancialYear;
  assessmentYear: string;
  regime: Regime;
  grossTotalIncome: number;
  standardDeduction: number;
  hraExemption: number;
  professionalTaxDeduction: number;
  sec24bDeduction: number;
  sec80CDeduction: number;
  sec80CCD1BDeduction: number;
  sec80CCD2Deduction: number;
  sec80DDeduction: number;
  sec80EDeduction: number;
  sec80GDeduction: number;
  sec80TTATB: number;
  secOtherDeduction: number;
  totalExemptions: number;
  totalDeductionsExcludingStdAndExemptions: number;
  totalDeductionsAndExemptions: number;
  taxableIncome: number;
  roundedTaxableIncome: number; // Sec 288A: rounded to nearest ₹10
  slabBreakdown: SlabBreakdownRow[];
  baseTax: number;
  rebate87A: number;
  marginalRelief87A: number;
  taxAfterRebate: number;
  surchargeRate: number;
  surcharge: number;
  surchargeMarginalRelief: number;
  taxPlusSurcharge: number;
  healthAndEducationCess: number;
  totalTaxPayable: number; // Sec 288B: rounded to nearest ₹10
  effectiveTaxRate: number;
  marginalSlabRate: number;
  netAnnualTakeHome: number;
  netMonthlyTakeHome: number;
  calculationSteps: CalculationStep[];
}

export interface TaxComparison {
  financialYear: FinancialYear;
  assessmentYear: string;
  newRegime: RegimeResult;
  oldRegime: RegimeResult;
  recommendedRegime: Regime;
  taxSavings: number;
  breakevenAdditionalDeduction: number; // Additional Old deductions needed to match New
  hraDetails: {
    actualHra: number;
    rentMinusTenPercentBasic: number;
    cityPercentLimit: number;
    eligibleExemption: number;
  };
  validationIssues: InputValidationIssue[];
  unsupportedWarnings: string[];
}

export interface DeductionOpportunity {
  id: string;
  section: string;
  title: string;
  regimesAllowed: string;
  currentAmount: number;
  statutoryCap: number;
  unusedHeadroom: number;
  estimatedOldTaxSaving: number;
  estimatedNewTaxSaving: number;
  roiPerRupee: number;
  priority: 'high' | 'medium' | 'low';
  lockInOrNote: string;
  fieldKey: keyof TaxInput;
}

export const STATUTORY_LIMITS = {
  standardDeductionNew: 75000,
  standardDeductionOld: 50000,
  professionalTaxMax: 2500,
  sec80C: 150000,
  sec80CCD1B: 50000,
  sec80CCD2RateNew: 0.14,
  sec80CCD2RateOldPrivate: 0.10,
  sec80CCD2RateOldGovt: 0.14,
  sec80DSelfBelow60: 25000,
  sec80DSelfSenior: 50000,
  sec80DParentsBelow60: 25000,
  sec80DParentsSenior: 50000,
  sec24bSelfOccupied: 200000,
  sec80TTA: 10000,
  sec80TTB: 50000,
  rebate87ANewLimit: 1200000,
  rebate87ANewMax: 60000,
  rebate87AOldLimit: 500000,
  rebate87AOldMax: 12500,
  cessRate: 0.04,
  maxAllowedMoney: 500000000,
} as const;

export const YEAR_TAX_RULES: Record<FinancialYear, YearTaxRuleSet> = {
  'FY 2025-26': {
    financialYear: 'FY 2025-26',
    assessmentYear: 'AY 2026-27',
    label: 'FY 2025–26 (AY 2026–27) · Union Budget 2025',
    standardDeductionNew: 75000,
    standardDeductionOld: 50000,
    rebate87ANewLimit: 1200000,
    rebate87ANewMax: 60000,
    rebate87AOldLimit: 500000,
    rebate87AOldMax: 12500,
    effectiveTaxFreeSalariedNew: 1275000,
    notes: 'Rebate u/s 87A raised to ₹60,000 for taxable income up to ₹12,00,000 under New Regime.',
    newSlabs: [
      { min: 0, max: 400000, rate: 0, label: 'Up to ₹4,00,000' },
      { min: 400000, max: 800000, rate: 0.05, label: '₹4,00,001 – ₹8,00,000' },
      { min: 800000, max: 1200000, rate: 0.10, label: '₹8,00,001 – ₹12,00,000' },
      { min: 1200000, max: 1600000, rate: 0.15, label: '₹12,00,001 – ₹16,00,000' },
      { min: 1600000, max: 2000000, rate: 0.20, label: '₹16,00,001 – ₹20,00,000' },
      { min: 2000000, max: 2400000, rate: 0.25, label: '₹20,00,001 – ₹24,00,000' },
      { min: 2400000, max: null, rate: 0.30, label: 'Above ₹24,00,000' },
    ],
  },
  'FY 2024-25': {
    financialYear: 'FY 2024-25',
    assessmentYear: 'AY 2025-26',
    label: 'FY 2024–25 (AY 2025–26) · Union Budget 2024',
    standardDeductionNew: 75000,
    standardDeductionOld: 50000,
    rebate87ANewLimit: 700000,
    rebate87ANewMax: 25000,
    rebate87AOldLimit: 500000,
    rebate87AOldMax: 12500,
    effectiveTaxFreeSalariedNew: 775000,
    notes: 'Rebate u/s 87A up to ₹25,000 for taxable income up to ₹7,00,000 under New Regime.',
    newSlabs: [
      { min: 0, max: 300000, rate: 0, label: 'Up to ₹3,00,000' },
      { min: 300000, max: 700000, rate: 0.05, label: '₹3,00,001 – ₹7,00,000' },
      { min: 700000, max: 1000000, rate: 0.10, label: '₹7,00,001 – ₹10,00,000' },
      { min: 1000000, max: 1200000, rate: 0.15, label: '₹10,00,001 – ₹12,00,000' },
      { min: 1200000, max: 1500000, rate: 0.20, label: '₹12,00,001 – ₹15,00,000' },
      { min: 1500000, max: null, rate: 0.30, label: 'Above ₹15,00,000' },
    ],
  },
};

export function resolveYearRules(fy?: FinancialYear): YearTaxRuleSet {
  if (fy && fy in YEAR_TAX_RULES) {
    return YEAR_TAX_RULES[fy];
  }
  return YEAR_TAX_RULES['FY 2025-26'];
}

function getOldRegimeSlabs(ageCategory: AgeCategory) {
  if (ageCategory === 'super_senior_80_plus') {
    return [
      { min: 0, max: 500000, rate: 0, label: 'Up to ₹5,00,000' },
      { min: 500000, max: 1000000, rate: 0.20, label: '₹5,00,001 – ₹10,00,000' },
      { min: 1000000, max: null, rate: 0.30, label: 'Above ₹10,00,000' },
    ];
  }
  if (ageCategory === 'senior_60_79') {
    return [
      { min: 0, max: 300000, rate: 0, label: 'Up to ₹3,00,000' },
      { min: 300000, max: 500000, rate: 0.05, label: '₹3,00,001 – ₹5,00,000' },
      { min: 500000, max: 1000000, rate: 0.20, label: '₹5,00,001 – ₹10,00,000' },
      { min: 1000000, max: null, rate: 0.30, label: 'Above ₹10,00,000' },
    ];
  }
  return [
    { min: 0, max: 250000, rate: 0, label: 'Up to ₹2,50,000' },
    { min: 250000, max: 500000, rate: 0.05, label: '₹2,50,001 – ₹5,00,000' },
    { min: 500000, max: 1000000, rate: 0.20, label: '₹5,00,001 – ₹10,00,000' },
    { min: 1000000, max: null, rate: 0.30, label: 'Above ₹10,00,000' },
  ];
}

function clampNonNegative(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(Math.round(val), STATUTORY_LIMITS.maxAllowedMoney);
}

/**
 * Section 288A: Total income rounded off to nearest multiple of ₹10 (standard half-up).
 */
export function roundToNearestTen(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val / 10) * 10;
}

export function validateTaxInput(input: TaxInput): InputValidationIssue[] {
  const issues: InputValidationIssue[] = [];
  const numericFields: Array<[keyof TaxInput, string]> = [
    ['basicSalary', 'Basic Salary'],
    ['hraReceived', 'HRA Received'],
    ['specialAllowances', 'Special Allowances'],
    ['savingsInterest', 'Savings Interest'],
    ['fdOtherInterest', 'FD / Other Interest'],
    ['rentalIncomeNet', 'Rental Income'],
    ['businessIncome', 'Business Income'],
    ['otherTaxableIncome', 'Other Taxable Income'],
    ['annualRentPaid', 'Annual Rent Paid'],
    ['professionalTax', 'Professional Tax'],
    ['sec80C', 'Section 80C'],
    ['sec80CCD1B', 'Section 80CCD(1B)'],
    ['sec80CCD2', 'Section 80CCD(2)'],
    ['sec80DSelf', 'Section 80D (Self)'],
    ['sec80DParents', 'Section 80D (Parents)'],
    ['sec24bHomeLoanInterest', 'Section 24(b)'],
    ['sec80EEducationLoan', 'Section 80E'],
    ['sec80GDonations', 'Section 80G'],
    ['secOtherDeductions', 'Other Deductions'],
  ];

  for (const [key, label] of numericFields) {
    const raw = input[key] as unknown as number;
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      issues.push({
        field: String(key),
        severity: 'error',
        message: `${label} is missing or invalid; treated as ₹0.`,
      });
    } else if (raw < 0) {
      issues.push({
        field: String(key),
        severity: 'error',
        message: `${label} cannot be negative; treated as ₹0.`,
      });
    } else if (raw > STATUTORY_LIMITS.maxAllowedMoney) {
      issues.push({
        field: String(key),
        severity: 'warning',
        message: `${label} exceeds the calculator ceiling of ₹50 Cr and was capped.`,
      });
    }
  }

  if (input.annualRentPaid > 0 && input.hraReceived === 0 && input.isSalaried) {
    issues.push({
      field: 'hraReceived',
      severity: 'warning',
      message: 'Rent paid is entered without HRA received; HRA exemption is ₹0. (If you receive no HRA, check Sec 80GG separately.)',
    });
  }

  if (input.basicSalary === 0 && (input.hraReceived > 0 || input.sec80CCD2 > 0) && input.isSalaried) {
    issues.push({
      field: 'basicSalary',
      severity: 'warning',
      message: 'Basic Salary is ₹0, so percentage-based caps for HRA and Sec 80CCD(2) evaluate to ₹0.',
    });
  }

  if (input.sec80C > STATUTORY_LIMITS.sec80C) {
    issues.push({
      field: 'sec80C',
      severity: 'warning',
      message: `Section 80C exceeds statutory cap; restricted to ${formatINR(STATUTORY_LIMITS.sec80C)}.`,
    });
  }

  if (input.sec80CCD1B > STATUTORY_LIMITS.sec80CCD1B) {
    issues.push({
      field: 'sec80CCD1B',
      severity: 'warning',
      message: `Section 80CCD(1B) exceeds statutory cap; restricted to ${formatINR(STATUTORY_LIMITS.sec80CCD1B)}.`,
    });
  }

  if (input.sec24bHomeLoanInterest > STATUTORY_LIMITS.sec24bSelfOccupied) {
    issues.push({
      field: 'sec24bHomeLoanInterest',
      severity: 'warning',
      message: `Section 24(b) self-occupied interest is capped at ${formatINR(STATUTORY_LIMITS.sec24bSelfOccupied)}.`,
    });
  }

  return issues;
}

export function getUnsupportedWarnings(input: TaxInput): string[] {
  const warnings: string[] = [];
  if (input.isResident === false) {
    warnings.push(
      'Non-Resident (NRI) status selected: Section 87A rebate is NOT available to NRIs, and DTAA/foreign income rules are outside this calculator.'
    );
  }
  if (input.hasSpecialRateIncome) {
    warnings.push(
      'Special-rate incomes (Equity STCG u/s 111A @ 20%, LTCG u/s 112A @ 12.5%, Crypto/VDA u/s 115BBH @ 30%, Lottery/Gaming u/s 115BBJ @ 30%) are taxed separately and must NOT be entered as slab-rate income.'
    );
  }
  return warnings;
}

export function calculateHRAExemption(input: TaxInput) {
  if (!input.isSalaried) {
    return {
      actualHra: 0,
      rentMinusTenPercentBasic: 0,
      cityPercentLimit: 0,
      eligibleExemption: 0,
    };
  }
  const basic = clampNonNegative(input.basicSalary);
  const actualHra = clampNonNegative(input.hraReceived);
  const rent = clampNonNegative(input.annualRentPaid);
  const rentMinusTenPercentBasic = Math.max(0, rent - Math.round(basic * 0.1));
  const cityPercentLimit = Math.round(basic * (input.cityType === 'metro' ? 0.5 : 0.4));
  const eligibleExemption = Math.max(0, Math.min(actualHra, rentMinusTenPercentBasic, cityPercentLimit));
  return {
    actualHra,
    rentMinusTenPercentBasic,
    cityPercentLimit,
    eligibleExemption,
  };
}

export function computeSlabTax(
  taxableIncome: number,
  slabs: Array<{ min: number; max: number | null; rate: number; label: string }>
): { rows: SlabBreakdownRow[]; total: number; marginalRate: number } {
  const safeIncome = Math.max(0, taxableIncome);
  let total = 0;
  let marginalRate = 0;
  const rows: SlabBreakdownRow[] = slabs.map((slab) => {
    const upper = slab.max ?? Infinity;
    const taxableAmount = Math.max(0, Math.min(safeIncome, upper) - slab.min);
    const tax = taxableAmount * slab.rate;
    if (taxableAmount > 0) marginalRate = slab.rate;
    total += tax;
    return {
      rangeLabel: slab.label,
      min: slab.min,
      max: slab.max,
      rate: slab.rate,
      taxableAmount: Math.round(taxableAmount),
      tax: Math.round(tax),
    };
  });
  return { rows, total: Math.round(total), marginalRate };
}

export function computeSurchargeWithMarginalRelief(
  taxableIncome: number,
  taxAfterRebate: number,
  slabs: Array<{ min: number; max: number | null; rate: number; label: string }>,
  regime: Regime
): { surchargeRate: number; surcharge: number; marginalRelief: number } {
  if (taxAfterRebate <= 0) {
    return { surchargeRate: 0, surcharge: 0, marginalRelief: 0 };
  }

  const thresholds =
    regime === 'new'
      ? [
          { limit: 20000000, rate: 0.25, prevRate: 0.15 },
          { limit: 10000000, rate: 0.15, prevRate: 0.10 },
          { limit: 5000000, rate: 0.10, prevRate: 0 },
        ]
      : [
          { limit: 50000000, rate: 0.37, prevRate: 0.25 },
          { limit: 20000000, rate: 0.25, prevRate: 0.15 },
          { limit: 10000000, rate: 0.15, prevRate: 0.10 },
          { limit: 5000000, rate: 0.10, prevRate: 0 },
        ];

  const matched = thresholds.find((t) => taxableIncome > t.limit);
  if (!matched) {
    return { surchargeRate: 0, surcharge: 0, marginalRelief: 0 };
  }

  const rawSurcharge = Math.round(taxAfterRebate * matched.rate);
  const totalWithSurcharge = taxAfterRebate + rawSurcharge;

  // Tax payable at exact threshold
  const taxAtLimit = computeSlabTax(matched.limit, slabs).total;
  const totalAtLimit = Math.round(taxAtLimit * (1 + matched.prevRate));
  const excessIncome = taxableIncome - matched.limit;
  const maxPayable = totalAtLimit + excessIncome;

  if (totalWithSurcharge > maxPayable) {
    const marginalRelief = totalWithSurcharge - maxPayable;
    return {
      surchargeRate: matched.rate,
      surcharge: rawSurcharge,
      marginalRelief: Math.round(marginalRelief),
    };
  }

  return { surchargeRate: matched.rate, surcharge: rawSurcharge, marginalRelief: 0 };
}

export function getGrossTotalIncome(input: TaxInput): number {
  return (
    clampNonNegative(input.basicSalary) +
    clampNonNegative(input.hraReceived) +
    clampNonNegative(input.specialAllowances) +
    clampNonNegative(input.savingsInterest) +
    clampNonNegative(input.fdOtherInterest) +
    clampNonNegative(input.rentalIncomeNet) +
    clampNonNegative(input.businessIncome) +
    clampNonNegative(input.otherTaxableIncome)
  );
}

export function getIncomeDistribution(input: TaxInput) {
  const salary =
    clampNonNegative(input.basicSalary) +
    clampNonNegative(input.hraReceived) +
    clampNonNegative(input.specialAllowances);
  const interest = clampNonNegative(input.savingsInterest) + clampNonNegative(input.fdOtherInterest);
  const rental = clampNonNegative(input.rentalIncomeNet);
  const business = clampNonNegative(input.businessIncome);
  const other = clampNonNegative(input.otherTaxableIncome);

  return [
    { name: 'Salary / Pension', value: salary, color: '#0f172a' },
    { name: 'Interest Income', value: interest, color: '#0f766e' },
    { name: 'Rental Income', value: rental, color: '#0ea5a4' },
    { name: 'Business / Freelance', value: business, color: '#475569' },
    { name: 'Other Income', value: other, color: '#94a3b8' },
  ].filter((d) => d.value > 0);
}

export function getEmployerNpsCap(input: TaxInput, regime: Regime): number {
  if (!input.isSalaried) return 0;
  const basic = clampNonNegative(input.basicSalary);
  if (regime === 'new') return Math.round(basic * STATUTORY_LIMITS.sec80CCD2RateNew);
  const rate =
    input.employmentSector === 'government'
      ? STATUTORY_LIMITS.sec80CCD2RateOldGovt
      : STATUTORY_LIMITS.sec80CCD2RateOldPrivate;
  return Math.round(basic * rate);
}

export function getHealthInsuranceCaps(input: TaxInput) {
  const selfCap =
    input.ageCategory === 'below_60'
      ? STATUTORY_LIMITS.sec80DSelfBelow60
      : STATUTORY_LIMITS.sec80DSelfSenior;
  const parentsCap = input.parentsAreSenior
    ? STATUTORY_LIMITS.sec80DParentsSenior
    : STATUTORY_LIMITS.sec80DParentsBelow60;
  return { selfCap, parentsCap, totalCap: selfCap + parentsCap };
}

export function computeRegime(input: TaxInput, regime: Regime): RegimeResult {
  const rules = resolveYearRules(input.financialYear);
  const grossTotalIncome = getGrossTotalIncome(input);
  const hraDetails = calculateHRAExemption(input);

  const isSenior = input.ageCategory !== 'below_60';
  const isResident = input.isResident !== false;
  const grossSalary =
    clampNonNegative(input.basicSalary) +
    clampNonNegative(input.hraReceived) +
    clampNonNegative(input.specialAllowances);

  const standardDeduction = input.isSalaried
    ? Math.min(
        grossSalary,
        regime === 'new' ? rules.standardDeductionNew : rules.standardDeductionOld
      )
    : 0;

  const employerNpsCap = getEmployerNpsCap(input, regime);
  const sec80CCD2Deduction = Math.min(clampNonNegative(input.sec80CCD2), employerNpsCap);

  let hraExemption = 0;
  let professionalTaxDeduction = 0;
  let sec24bDeduction = 0;
  let sec80CDeduction = 0;
  let sec80CCD1BDeduction = 0;
  let sec80DDeduction = 0;
  let sec80EDeduction = 0;
  let sec80GDeduction = 0;
  let sec80TTATB = 0;
  let secOtherDeduction = 0;

  if (regime === 'old') {
    hraExemption = hraDetails.eligibleExemption;
    professionalTaxDeduction = input.isSalaried
      ? Math.min(clampNonNegative(input.professionalTax), STATUTORY_LIMITS.professionalTaxMax)
      : 0;
    sec24bDeduction = Math.min(
      clampNonNegative(input.sec24bHomeLoanInterest),
      STATUTORY_LIMITS.sec24bSelfOccupied
    );
    sec80CDeduction = Math.min(clampNonNegative(input.sec80C), STATUTORY_LIMITS.sec80C);
    sec80CCD1BDeduction = Math.min(clampNonNegative(input.sec80CCD1B), STATUTORY_LIMITS.sec80CCD1B);
    const { selfCap, parentsCap } = getHealthInsuranceCaps(input);
    sec80DDeduction =
      Math.min(clampNonNegative(input.sec80DSelf), selfCap) +
      Math.min(clampNonNegative(input.sec80DParents), parentsCap);
    sec80EDeduction = clampNonNegative(input.sec80EEducationLoan);
    sec80GDeduction = clampNonNegative(input.sec80GDonations);
    sec80TTATB = isSenior
      ? Math.min(
          clampNonNegative(input.savingsInterest) + clampNonNegative(input.fdOtherInterest),
          STATUTORY_LIMITS.sec80TTB
        )
      : Math.min(clampNonNegative(input.savingsInterest), STATUTORY_LIMITS.sec80TTA);
    secOtherDeduction = clampNonNegative(input.secOtherDeductions);
  }

  const totalExemptions = hraExemption + professionalTaxDeduction;
  const totalDeductionsExcludingStdAndExemptions =
    sec24bDeduction +
    sec80CDeduction +
    sec80CCD1BDeduction +
    sec80CCD2Deduction +
    sec80DDeduction +
    sec80EDeduction +
    sec80GDeduction +
    sec80TTATB +
    secOtherDeduction;

  const totalDeductionsAndExemptions =
    standardDeduction + totalExemptions + totalDeductionsExcludingStdAndExemptions;

  const taxableIncome = Math.max(0, grossTotalIncome - totalDeductionsAndExemptions);
  const roundedTaxableIncome = roundToNearestTen(taxableIncome);

  const slabs = regime === 'new' ? rules.newSlabs : getOldRegimeSlabs(input.ageCategory);
  const { rows: slabBreakdown, total: baseTax, marginalRate: marginalSlabRate } = computeSlabTax(
    roundedTaxableIncome,
    slabs
  );

  // Section 87A Rebate & Marginal Relief (Resident individuals only)
  let rebate87A = 0;
  let marginalRelief87A = 0;
  if (isResident) {
    if (regime === 'new') {
      if (roundedTaxableIncome <= rules.rebate87ANewLimit) {
        rebate87A = Math.min(baseTax, rules.rebate87ANewMax);
      } else {
        const excessOverLimit = roundedTaxableIncome - rules.rebate87ANewLimit;
        if (baseTax > excessOverLimit) {
          marginalRelief87A = baseTax - excessOverLimit;
        }
      }
    } else {
      if (roundedTaxableIncome <= rules.rebate87AOldLimit) {
        rebate87A = Math.min(baseTax, rules.rebate87AOldMax);
      }
    }
  }

  const taxAfterRebate = Math.max(0, baseTax - rebate87A - marginalRelief87A);
  const {
    surchargeRate,
    surcharge,
    marginalRelief: surchargeMarginalRelief,
  } = computeSurchargeWithMarginalRelief(roundedTaxableIncome, taxAfterRebate, slabs, regime);

  const totalMarginalRelief = marginalRelief87A + surchargeMarginalRelief;
  const taxPlusSurcharge = Math.max(0, taxAfterRebate + surcharge - surchargeMarginalRelief);
  const healthAndEducationCess = Math.round(taxPlusSurcharge * STATUTORY_LIMITS.cessRate);
  const totalTaxPayable = roundToNearestTen(taxPlusSurcharge + healthAndEducationCess);

  const effectiveTaxRate = grossTotalIncome > 0 ? (totalTaxPayable / grossTotalIncome) * 100 : 0;
  const netAnnualTakeHome = Math.max(0, grossTotalIncome - totalTaxPayable);
  const netMonthlyTakeHome = Math.round(netAnnualTakeHome / 12);

  const activeSlabLabels = slabBreakdown
    .filter((r) => r.taxableAmount > 0)
    .map((r) => `${r.rangeLabel} @ ${Math.round(r.rate * 100)}%`)
    .join(', ');

  const calculationSteps: CalculationStep[] = [
    {
      stepNumber: 1,
      label: 'Gross Total Income',
      amount: grossTotalIncome,
      displayValue: formatINR(grossTotalIncome),
      explanation: 'Sum of annual salary/pension, interest, net rental income, business profit, and other slab-rate income.',
    },
    {
      stepNumber: 2,
      label: 'Eligible Exemptions',
      amount: -totalExemptions,
      displayValue: totalExemptions > 0 ? `−${formatINR(totalExemptions)}` : '₹0',
      explanation:
        regime === 'old'
          ? 'Includes HRA exemption u/s 10(13A) and Professional Tax u/s 16(iii).'
          : 'HRA and Professional Tax exemptions are not claimed under the New Tax Regime.',
    },
    {
      stepNumber: 3,
      label: 'Standard Deduction',
      amount: -standardDeduction,
      displayValue: standardDeduction > 0 ? `−${formatINR(standardDeduction)}` : '₹0',
      explanation: input.isSalaried
        ? `Flat deduction of ${formatINR(regime === 'new' ? rules.standardDeductionNew : rules.standardDeductionOld)} allowed for salaried taxpayers and pensioners.`
        : 'Standard deduction applies only to salaried employees and pensioners.',
    },
    {
      stepNumber: 4,
      label: 'Eligible Deductions',
      amount: -totalDeductionsExcludingStdAndExemptions,
      displayValue:
        totalDeductionsExcludingStdAndExemptions > 0
          ? `−${formatINR(totalDeductionsExcludingStdAndExemptions)}`
          : '₹0',
      explanation:
        regime === 'new'
          ? 'Only Employer NPS contribution u/s 80CCD(2) (up to 14% of Basic) is eligible under the New Regime.'
          : 'Combined deductions under Sec 24(b), 80C, 80CCD(1B), 80CCD(2), 80D, 80E, 80G, and 80TTA/TTB.',
    },
    {
      stepNumber: 5,
      label: 'Taxable Income (u/s 288A)',
      amount: roundedTaxableIncome,
      displayValue: formatINR(roundedTaxableIncome),
      explanation: 'Gross income minus exemptions and deductions, rounded to the nearest multiple of ₹10.',
    },
    {
      stepNumber: 6,
      label: 'Applicable Tax Slabs',
      amount: Math.round(marginalSlabRate * 100),
      displayValue: activeSlabLabels ? `Up to ${Math.round(marginalSlabRate * 100)}%` : 'Nil (0%)',
      explanation: activeSlabLabels
        ? `Income falls across: ${activeSlabLabels}.`
        : 'Taxable income falls completely within the 0% tax-free slab.',
    },
    {
      stepNumber: 7,
      label: 'Tax Before Rebate',
      amount: baseTax,
      displayValue: formatINR(baseTax),
      explanation: 'Total income tax calculated progressively across your applicable slab rates.',
    },
    {
      stepNumber: 8,
      label: 'Rebate u/s 87A',
      amount: -rebate87A,
      displayValue: rebate87A > 0 ? `−${formatINR(rebate87A)}` : '₹0',
      explanation: !isResident
        ? 'Not applicable because Non-Resident (NRI) taxpayers cannot claim Section 87A rebate.'
        : regime === 'new'
        ? `Available for resident individuals with taxable income up to ${formatINR(rules.rebate87ANewLimit)} (max ${formatINR(rules.rebate87ANewMax)}).`
        : `Available for resident individuals with taxable income up to ${formatINR(rules.rebate87AOldLimit)} (max ${formatINR(rules.rebate87AOldMax)}).`,
    },
    {
      stepNumber: 9,
      label: 'Surcharge',
      amount: surcharge,
      displayValue: surcharge > 0 ? formatINR(surcharge) : '₹0',
      explanation:
        surchargeRate > 0
          ? `High-income surcharge applied at ${Math.round(surchargeRate * 100)}% on tax after rebate.`
          : 'No surcharge applies because taxable income is at or below ₹50,00,000.',
    },
    {
      stepNumber: 10,
      label: 'Marginal Relief',
      amount: -totalMarginalRelief,
      displayValue: totalMarginalRelief > 0 ? `−${formatINR(totalMarginalRelief)}` : '₹0',
      explanation:
        totalMarginalRelief > 0
          ? 'Caps incremental tax so crossing a rebate or surcharge threshold never leaves you worse off.'
          : 'Not triggered at your current taxable income level.',
    },
    {
      stepNumber: 11,
      label: 'Health & Education Cess (4%)',
      amount: healthAndEducationCess,
      displayValue: formatINR(healthAndEducationCess),
      explanation: 'Mandatory 4% cess levied on income tax plus surcharge (after rebate and marginal relief).',
    },
    {
      stepNumber: 12,
      label: 'Final Tax Liability (u/s 288B)',
      amount: totalTaxPayable,
      displayValue: formatINR(totalTaxPayable),
      explanation: `Final annual payable tax rounded to the nearest ₹10 (${effectiveTaxRate.toFixed(2)}% of gross income).`,
    },
  ];

  return {
    financialYear: rules.financialYear,
    assessmentYear: rules.assessmentYear,
    regime,
    grossTotalIncome,
    standardDeduction,
    hraExemption,
    professionalTaxDeduction,
    sec24bDeduction,
    sec80CDeduction,
    sec80CCD1BDeduction,
    sec80CCD2Deduction,
    sec80DDeduction,
    sec80EDeduction,
    sec80GDeduction,
    sec80TTATB,
    secOtherDeduction,
    totalExemptions,
    totalDeductionsExcludingStdAndExemptions,
    totalDeductionsAndExemptions,
    taxableIncome,
    roundedTaxableIncome,
    slabBreakdown,
    baseTax,
    rebate87A,
    marginalRelief87A,
    taxAfterRebate,
    surchargeRate,
    surcharge,
    surchargeMarginalRelief,
    taxPlusSurcharge,
    healthAndEducationCess,
    totalTaxPayable,
    effectiveTaxRate,
    marginalSlabRate,
    netAnnualTakeHome,
    netMonthlyTakeHome,
    calculationSteps,
  };
}

export function compareTaxRegimes(input: TaxInput): TaxComparison {
  const rules = resolveYearRules(input.financialYear);
  const newRegime = computeRegime(input, 'new');
  const oldRegime = computeRegime(input, 'old');
  const hraDetails = calculateHRAExemption(input);
  const validationIssues = validateTaxInput(input);
  const unsupportedWarnings = getUnsupportedWarnings(input);

  const recommendedRegime: Regime =
    oldRegime.totalTaxPayable < newRegime.totalTaxPayable ? 'old' : 'new';
  const taxSavings = Math.abs(oldRegime.totalTaxPayable - newRegime.totalTaxPayable);

  // Calculate minimum additional Old Regime deduction needed for Old Tax <= New Tax
  let breakevenAdditionalDeduction = 0;
  if (oldRegime.totalTaxPayable > newRegime.totalTaxPayable) {
    let low = 0;
    let high = oldRegime.taxableIncome;
    for (let i = 0; i < 40; i++) {
      const mid = Math.floor((low + high) / 2);
      const testInput: TaxInput = {
        ...input,
        secOtherDeductions: clampNonNegative(input.secOtherDeductions) + mid,
      };
      const testOld = computeRegime(testInput, 'old');
      if (testOld.totalTaxPayable <= newRegime.totalTaxPayable) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    breakevenAdditionalDeduction = roundToNearestTen(high);
  }

  return {
    financialYear: rules.financialYear,
    assessmentYear: rules.assessmentYear,
    newRegime,
    oldRegime,
    recommendedRegime,
    taxSavings,
    breakevenAdditionalDeduction,
    hraDetails,
    validationIssues,
    unsupportedWarnings,
  };
}

export function generateIncomeCurve(input: TaxInput) {
  const rules = resolveYearRules(input.financialYear);
  const points: Array<{
    incomeLabel: string;
    grossIncome: number;
    newTax: number;
    oldTax: number;
  }> = [];

  const currentGross = getGrossTotalIncome(input);
  const salaryRatio = currentGross > 0 ? input.basicSalary / currentGross : 0.5;
  const maxIncome = Math.max(3600000, Math.ceil(currentGross / 400000) * 400000 + 800000);
  const zeroPoint = rules.effectiveTaxFreeSalariedNew;
  const steps = Array.from(
    new Set([400000, 600000, 775000, 800000, 1000000, 1200000, zeroPoint, 1500000, 1800000, 2000000, 2400000, 2800000, 3200000, 3600000])
  ).sort((a, b) => a - b);
  if (maxIncome > 3600000) steps.push(maxIncome);

  for (const gross of steps) {
    const basic = Math.round(gross * salaryRatio);
    const otherSalary = Math.max(0, gross - basic - input.hraReceived);
    const probe: TaxInput = {
      ...input,
      basicSalary: basic,
      specialAllowances: otherSalary,
      savingsInterest: 0,
      fdOtherInterest: 0,
      rentalIncomeNet: 0,
      businessIncome: 0,
      otherTaxableIncome: 0,
    };
    const comp = compareTaxRegimes(probe);
    points.push({
      incomeLabel: `₹${(gross / 100000).toFixed(gross % 100000 === 0 ? 0 : 2)}L`,
      grossIncome: gross,
      newTax: comp.newRegime.totalTaxPayable,
      oldTax: comp.oldRegime.totalTaxPayable,
    });
  }
  return points;
}

export function analyzeDeductionOpportunities(input: TaxInput): DeductionOpportunity[] {
  const baseline = compareTaxRegimes(input);
  const employerNpsCapNew = getEmployerNpsCap(input, 'new');
  const { selfCap, parentsCap } = getHealthInsuranceCaps(input);

  const candidates: Array<{
    id: string;
    section: string;
    title: string;
    regimesAllowed: string;
    currentAmount: number;
    statutoryCap: number;
    lockInOrNote: string;
    fieldKey: keyof TaxInput;
  }> = [
    {
      id: '80c',
      section: 'Section 80C',
      title: 'EPF, PPF, ELSS & Tax-Saver Investments',
      regimesAllowed: 'Old Regime only',
      currentAmount: clampNonNegative(input.sec80C),
      statutoryCap: STATUTORY_LIMITS.sec80C,
      lockInOrNote: 'ELSS (3 yr lock-in), PPF (15 yr), EPF (retirement), Tuition fees or Home Loan Principal.',
      fieldKey: 'sec80C',
    },
    {
      id: '80ccd1b',
      section: 'Section 80CCD(1B)',
      title: 'Additional Self NPS Contribution',
      regimesAllowed: 'Old Regime only',
      currentAmount: clampNonNegative(input.sec80CCD1B),
      statutoryCap: STATUTORY_LIMITS.sec80CCD1B,
      lockInOrNote: 'Locked until age 60 (partial withdrawal permitted for specific goals).',
      fieldKey: 'sec80CCD1B',
    },
    {
      id: '80ccd2',
      section: 'Section 80CCD(2)',
      title: 'Employer Corporate NPS Contribution',
      regimesAllowed: 'Both Old & New Regimes',
      currentAmount: clampNonNegative(input.sec80CCD2),
      statutoryCap: employerNpsCapNew,
      lockInOrNote: 'High-impact lever: eligible even under the New Regime up to 14% of Basic Salary.',
      fieldKey: 'sec80CCD2',
    },
    {
      id: '80d_self',
      section: 'Section 80D (Self)',
      title: 'Health Insurance — Self, Spouse & Children',
      regimesAllowed: 'Old Regime only',
      currentAmount: clampNonNegative(input.sec80DSelf),
      statutoryCap: selfCap,
      lockInOrNote: 'Includes up to ₹5,000 preventive health check-up within overall cap.',
      fieldKey: 'sec80DSelf',
    },
    {
      id: '80d_parents',
      section: 'Section 80D (Parents)',
      title: input.parentsAreSenior
        ? 'Health Insurance — Senior Citizen Parents'
        : 'Health Insurance — Parents',
      regimesAllowed: 'Old Regime only',
      currentAmount: clampNonNegative(input.sec80DParents),
      statutoryCap: parentsCap,
      lockInOrNote: input.parentsAreSenior
        ? 'Includes medical expenditure up to ₹50,000 if parents are uninsured.'
        : 'Increases to ₹50,000 once parents turn 60+.',
      fieldKey: 'sec80DParents',
    },
    {
      id: '24b',
      section: 'Section 24(b)',
      title: 'Home Loan Interest (Self-Occupied)',
      regimesAllowed: 'Old Regime only',
      currentAmount: clampNonNegative(input.sec24bHomeLoanInterest),
      statutoryCap: STATUTORY_LIMITS.sec24bSelfOccupied,
      lockInOrNote: 'Applicable only if you have an active housing loan for a self-occupied home.',
      fieldKey: 'sec24bHomeLoanInterest',
    },
  ];

  return candidates
    .map((c): DeductionOpportunity | null => {
      if (c.statutoryCap <= 0) {
        return null;
      }
      const unusedHeadroom = Math.max(0, c.statutoryCap - c.currentAmount);
      const testInput: TaxInput = {
        ...input,
        [c.fieldKey]: c.statutoryCap,
      };
      const after = compareTaxRegimes(testInput);
      const estimatedOldTaxSaving = Math.max(0, baseline.oldRegime.totalTaxPayable - after.oldRegime.totalTaxPayable);
      const estimatedNewTaxSaving = Math.max(0, baseline.newRegime.totalTaxPayable - after.newRegime.totalTaxPayable);
      const bestSaving = Math.max(estimatedOldTaxSaving, estimatedNewTaxSaving);
      const roiPerRupee = unusedHeadroom > 0 ? bestSaving / unusedHeadroom : 0;

      const priority: 'high' | 'medium' | 'low' =
        c.id === '80ccd2' && estimatedNewTaxSaving > 0
          ? 'high'
          : roiPerRupee >= 0.25 && unusedHeadroom > 0
          ? 'high'
          : roiPerRupee >= 0.10 && unusedHeadroom > 0
          ? 'medium'
          : 'low';

      return {
        ...c,
        unusedHeadroom,
        estimatedOldTaxSaving,
        estimatedNewTaxSaving,
        roiPerRupee,
        priority,
      };
    })
    .filter((item): item is DeductionOpportunity => item !== null)
    .sort((a, b) => {
      const bestA = Math.max(a.estimatedNewTaxSaving, a.estimatedOldTaxSaving);
      const bestB = Math.max(b.estimatedNewTaxSaving, b.estimatedOldTaxSaving);
      return bestB - bestA;
    });
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatINRCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 10000000) return `₹${(safe / 10000000).toFixed(2)}Cr`;
  if (Math.abs(safe) >= 100000) return `₹${(safe / 100000).toFixed(2)}L`;
  return formatINR(safe);
}

export const SAMPLE_PERSONAS: Array<{ id: string; label: string; subtitle: string; input: TaxInput }> = [
  {
    id: 'early_career',
    label: 'Early Career',
    subtitle: '₹12.5L Salaried · Zero Tax',
    input: {
      planName: 'Early Career Profile (₹12.5L)',
      financialYear: 'FY 2025-26',
      ageCategory: 'below_60',
      isSalaried: true,
      employmentSector: 'private',
      cityType: 'metro',
      isResident: true,
      hasSpecialRateIncome: false,
      basicSalary: 625000,
      hraReceived: 250000,
      specialAllowances: 350000,
      savingsInterest: 10000,
      fdOtherInterest: 15000,
      rentalIncomeNet: 0,
      businessIncome: 0,
      otherTaxableIncome: 0,
      annualRentPaid: 240000,
      professionalTax: 2400,
      sec80C: 90000,
      sec80CCD1B: 0,
      sec80CCD2: 0,
      sec80DSelf: 18000,
      sec80DParents: 0,
      parentsAreSenior: false,
      sec24bHomeLoanInterest: 0,
      sec80EEducationLoan: 0,
      sec80GDonations: 0,
      secOtherDeductions: 0,
    },
  },
  {
    id: 'mid_career',
    label: 'Mid-Career',
    subtitle: '₹18.5L Salaried · Metro HRA',
    input: {
      planName: 'Mid-Career Salaried (₹18.5L)',
      financialYear: 'FY 2025-26',
      ageCategory: 'below_60',
      isSalaried: true,
      employmentSector: 'private',
      cityType: 'metro',
      isResident: true,
      hasSpecialRateIncome: false,
      basicSalary: 900000,
      hraReceived: 360000,
      specialAllowances: 540000,
      savingsInterest: 12000,
      fdOtherInterest: 38000,
      rentalIncomeNet: 0,
      businessIncome: 0,
      otherTaxableIncome: 0,
      annualRentPaid: 384000,
      professionalTax: 2500,
      sec80C: 150000,
      sec80CCD1B: 50000,
      sec80CCD2: 45000,
      sec80DSelf: 25000,
      sec80DParents: 40000,
      parentsAreSenior: true,
      sec24bHomeLoanInterest: 0,
      sec80EEducationLoan: 0,
      sec80GDonations: 0,
      secOtherDeductions: 0,
    },
  },
  {
    id: 'senior_exec',
    label: 'Senior Executive',
    subtitle: '₹32L CTC · Home Loan',
    input: {
      planName: 'Senior Executive with Home Loan',
      financialYear: 'FY 2025-26',
      ageCategory: 'below_60',
      isSalaried: true,
      employmentSector: 'private',
      cityType: 'metro',
      isResident: true,
      hasSpecialRateIncome: false,
      basicSalary: 1450000,
      hraReceived: 580000,
      specialAllowances: 1090000,
      savingsInterest: 18000,
      fdOtherInterest: 62000,
      rentalIncomeNet: 0,
      businessIncome: 0,
      otherTaxableIncome: 0,
      annualRentPaid: 0,
      professionalTax: 2500,
      sec80C: 150000,
      sec80CCD1B: 50000,
      sec80CCD2: 100000,
      sec80DSelf: 25000,
      sec80DParents: 50000,
      parentsAreSenior: true,
      sec24bHomeLoanInterest: 200000,
      sec80EEducationLoan: 0,
      sec80GDonations: 15000,
      secOtherDeductions: 0,
    },
  },
  {
    id: 'senior_citizen',
    label: 'Senior Citizen',
    subtitle: '₹14.2L Pension & FD',
    input: {
      planName: 'Senior Citizen Pensioner',
      financialYear: 'FY 2025-26',
      ageCategory: 'senior_60_79',
      isSalaried: true,
      employmentSector: 'government',
      cityType: 'non_metro',
      isResident: true,
      hasSpecialRateIncome: false,
      basicSalary: 920000,
      hraReceived: 0,
      specialAllowances: 0,
      savingsInterest: 45000,
      fdOtherInterest: 315000,
      rentalIncomeNet: 140000,
      businessIncome: 0,
      otherTaxableIncome: 0,
      annualRentPaid: 0,
      professionalTax: 0,
      sec80C: 150000,
      sec80CCD1B: 0,
      sec80CCD2: 0,
      sec80DSelf: 50000,
      sec80DParents: 0,
      parentsAreSenior: false,
      sec24bHomeLoanInterest: 0,
      sec80EEducationLoan: 0,
      sec80GDonations: 10000,
      secOtherDeductions: 0,
    },
  },
];

export const DEFAULT_TAX_INPUT: TaxInput = SAMPLE_PERSONAS[1].input;
