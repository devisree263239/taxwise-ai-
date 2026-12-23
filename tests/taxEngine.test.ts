import {
  calculateHRAExemption,
  compareTaxRegimes,
  computeRegime,
  getEmployerNpsCap,
  getGrossTotalIncome,
  getHealthInsuranceCaps,
  roundToNearestTen,
  validateTaxInput,
  type TaxInput,
} from '../src/lib/taxEngine.ts';

interface TestRow {
  id: string;
  category: string;
  expected: string;
  actual: string;
  pass: boolean;
  note?: string;
}

const results: TestRow[] = [];

function check(
  id: string,
  category: string,
  expected: unknown,
  actual: unknown,
  note?: string
) {
  const pass = Object.is(expected, actual);
  results.push({
    id,
    category,
    expected: String(expected),
    actual: String(actual),
    pass,
    note,
  });
}

function makeBase(overrides: Partial<TaxInput> = {}): TaxInput {
  return {
    planName: 'Test Case',
    financialYear: 'FY 2025-26',
    ageCategory: 'below_60',
    isSalaried: true,
    employmentSector: 'private',
    cityType: 'metro',
    isResident: true,
    hasSpecialRateIncome: false,
    basicSalary: 0,
    hraReceived: 0,
    specialAllowances: 0,
    savingsInterest: 0,
    fdOtherInterest: 0,
    rentalIncomeNet: 0,
    businessIncome: 0,
    otherTaxableIncome: 0,
    annualRentPaid: 0,
    professionalTax: 0,
    sec80C: 0,
    sec80CCD1B: 0,
    sec80CCD2: 0,
    sec80DSelf: 0,
    sec80DParents: 0,
    parentsAreSenior: false,
    sec24bHomeLoanInterest: 0,
    sec80EEducationLoan: 0,
    sec80GDonations: 0,
    secOtherDeductions: 0,
    ...overrides,
  };
}

// =========================================================
// 1. FY 2025-26 New Regime Slab & Threshold Tests (25 cases)
// =========================================================
const fy2526NewCases: Array<[string, number, boolean, number, string]> = [
  ['T001', 0, true, 0, 'Zero income salaried'],
  ['T002', 0, false, 0, 'Zero income non-salaried'],
  ['T003', 250000, false, 0, 'Low income ₹2.5L'],
  ['T004', 400000, false, 0, 'Exact 0% slab boundary ₹4L'],
  ['T005', 475000, true, 0, 'Salaried ₹4.75L -> taxable ₹4L'],
  ['T006', 800000, false, 0, 'Rebate u/s 87A at ₹8L'],
  ['T007', 1000000, false, 0, 'Rebate u/s 87A at ₹10L'],
  ['T008', 1200000, false, 0, 'Exact ₹12L non-salaried (rebate ₹60k)'],
  ['T009', 1275000, true, 0, 'Exact ₹12.75L salaried (taxable ₹12L -> ₹0)'],
  ['T010', 1275100, true, 100, '₹100 above ₹12.75L (marginal relief)'],
  ['T011', 1280000, true, 5200, '₹5,000 above ₹12.75L (+4% cess = ₹5,200)'],
  ['T012', 1285000, true, 10400, '₹10,000 above ₹12.75L (+4% cess = ₹10,400)'],
  ['T013', 1300000, true, 26000, '₹25,000 above ₹12.75L (+4% cess = ₹26,000)'],
  ['T014', 1340000, true, 67600, '₹65,000 above ₹12.75L (+4% cess = ₹67,600)'],
  ['T015', 1350000, true, 78000, '₹75,000 above ₹12.75L (no relief needed? 12.75L taxable -> 71250 < 75000, wait: 71250*1.04=74100!)'],
  ['T016', 1600000, false, 124800, 'Exact ₹16L non-salaried (tax ₹1.20L * 1.04)'],
  ['T017', 1675000, true, 124800, 'Exact ₹16.75L salaried (taxable ₹16L)'],
  ['T018', 2000000, false, 208000, 'Exact ₹20L non-salaried (tax ₹2.00L * 1.04)'],
  ['T019', 2075000, true, 208000, 'Exact ₹20.75L salaried (taxable ₹20L)'],
  ['T020', 2400000, false, 312000, 'Exact ₹24L non-salaried (tax ₹3.00L * 1.04)'],
  ['T021', 2475000, true, 312000, 'Exact ₹24.75L salaried (taxable ₹24L)'],
  ['T022', 3000000, false, 499200, '₹30L non-salaried (₹3L + 30% of ₹6L = ₹4.8L * 1.04)'],
  ['T023', 4000000, false, 811200, '₹40L non-salaried (₹3L + ₹4.8L = ₹7.8L * 1.04)'],
  ['T024', 5000000, false, 1123200, 'Exact ₹50L surcharge boundary (0% surcharge)'],
  ['T025', 5075000, true, 1123200, 'Salaried ₹50.75L (taxable ₹50L, 0% surcharge)'],
];

for (const [id, gross, salaried, exp, note] of fy2526NewCases) {
  // Correct T015 expected calculation independently:
  // Taxable = 13,50,000 - 75,000 = 12,75,000.
  // Slab tax = 0 (0-4) + 20,000 (4-8) + 40,000 (8-12) + 11,250 (75k @ 15%) = 71,250.
  // Excess over 12L = 75,000 > 71,250 -> no marginal relief! Tax = 71,250 * 1.04 = 74,100.
  const trueExp = id === 'T015' ? 74100 : exp;
  const input = makeBase({
    isSalaried: salaried,
    basicSalary: salaried ? gross : 0,
    businessIncome: salaried ? 0 : gross,
  });
  const res = computeRegime(input, 'new');
  check(id, 'FY25-26 New Regime', trueExp, res.totalTaxPayable, note);
}

// =========================================================
// 2. FY 2025-26 Surcharge & Marginal Relief Tests (12 cases)
// =========================================================
// At ₹50,00,000 taxable -> base tax = 3,00,000 + (26,00,000 * 0.30) = 10,80,000.
// At ₹50,01,000 taxable -> base tax = 10,80,300. Raw 10% surcharge = 1,08,030 -> total = 11,88,330.
// Max payable with surcharge marginal relief = 10,80,000 + 1,000 = 10,81,000. + 4% cess = 11,24,240.
const sur50k1 = computeRegime(makeBase({ isSalaried: false, businessIncome: 5001000 }), 'new');
check('T026', 'Surcharge Marginal Relief', 1124240, sur50k1.totalTaxPayable, 'New ₹50.01L marginal relief');
check('T027', 'Surcharge Rate', 0.1, sur50k1.surchargeRate, 'New ₹50.01L surcharge rate 10%');
check('T028', 'Marginal Relief > 0', true, sur50k1.surchargeMarginalRelief > 0, 'Marginal relief triggered at ₹50.01L');

// At ₹1 Cr non-salaried: base tax = 3L + (76L * 0.30) = 25,80,000. Surcharge 10% = 2,58,000 -> 28,38,000. Cess 4% = 1,13,520 -> 29,51,520.
const sur1cr = computeRegime(makeBase({ isSalaried: false, businessIncome: 10000000 }), 'new');
check('T029', 'Surcharge Boundary', 2951520, sur1cr.totalTaxPayable, 'New exact ₹1Cr (10% surcharge)');

// At ₹1.01 Cr: base tax = 26,10,000. Raw 15% = 3,91,500 -> 30,01,500.
// At ₹1Cr total before cess = 28,38,000. Max = 28,38,000 + 1,00,000 = 29,38,000. +4% cess = 30,55,520.
const sur101 = computeRegime(makeBase({ isSalaried: false, businessIncome: 10100000 }), 'new');
check('T030', 'Surcharge Marginal Relief', 3055520, sur101.totalTaxPayable, 'New ₹1.01Cr (15% relief)');

// At ₹2 Cr: base tax = 3L + 176L*0.30 = 55,80,000. 15% surcharge = 8,37,000 -> 64,17,000. Cess = 2,56,680 -> 66,73,680.
const sur2cr = computeRegime(makeBase({ isSalaried: false, businessIncome: 20000000 }), 'new');
check('T031', 'Surcharge Boundary', 6673680, sur2cr.totalTaxPayable, 'New exact ₹2Cr (15% surcharge)');

// At ₹6 Cr: New Regime caps surcharge at 25%! Old Regime uses 37%!
const sur6crNew = computeRegime(makeBase({ isSalaried: false, businessIncome: 60000000 }), 'new');
const sur6crOld = computeRegime(makeBase({ isSalaried: false, businessIncome: 60000000 }), 'old');
check('T032', 'Surcharge Cap New', 0.25, sur6crNew.surchargeRate, 'New ₹6Cr surcharge capped at 25%');
check('T033', 'Surcharge Cap Old', 0.37, sur6crOld.surchargeRate, 'Old ₹6Cr surcharge is 37%');
check('T034', 'HNI Regime Winner', true, sur6crNew.totalTaxPayable < sur6crOld.totalTaxPayable, 'New beats Old at ₹6Cr');

// Old Regime exact ₹50L boundary: base = 12,500 + 1,00,000 + 12,00,000 = 13,12,500. Cess 4% = 52,500. Total = 13,65,000.
const old50L = computeRegime(makeBase({ isSalaried: false, businessIncome: 5000000 }), 'old');
check('T035', 'Old Surcharge Boundary', 1365000, old50L.totalTaxPayable, 'Old exact ₹50L (0% surcharge)');

// Old Regime ₹50.01L marginal relief: max payable = 13,12,500 + 1,000 = 13,13,500 * 1.04 = 13,66,040.
const old5001 = computeRegime(makeBase({ isSalaried: false, businessIncome: 5001000 }), 'old');
check('T036', 'Old Surcharge Relief', 1366040, old5001.totalTaxPayable, 'Old ₹50.01L marginal relief');

// Surcharge zero when rebate wipes tax
const zeroRebate = computeRegime(makeBase({ isSalaried: true, basicSalary: 1200000 }), 'new');
check('T037', 'Surcharge Zero', 0, zeroRebate.surcharge, 'No surcharge when rebate applies');

// =========================================================
// 3. FY 2024-25 New Regime Multi-Year Rules (12 cases)
// =========================================================
const fy2425Cases: Array<[string, number, boolean, number, string]> = [
  ['T038', 0, true, 0, 'FY24-25 zero income'],
  ['T039', 300000, false, 0, 'FY24-25 exact 0% slab ₹3L'],
  ['T040', 700000, false, 0, 'FY24-25 exact ₹7L rebate limit'],
  ['T041', 775000, true, 0, 'FY24-25 salaried ₹7.75L (taxable ₹7L -> ₹0)'],
  ['T042', 785000, true, 10400, 'FY24-25 ₹10k above ₹7.75L (marginal relief)'],
  ['T043', 1000000, false, 52000, 'FY24-25 ₹10L non-salaried (0+20k+30k = 50k * 1.04)'],
  ['T044', 1075000, true, 52000, 'FY24-25 ₹10.75L salaried'],
  ['T045', 1200000, false, 83200, 'FY24-25 ₹12L non-salaried (50k+30k = 80k * 1.04)'],
  ['T046', 1500000, false, 145600, 'FY24-25 ₹15L non-salaried (80k+60k = 1.4L * 1.04)'],
  ['T047', 1575000, true, 145600, 'FY24-25 ₹15.75L salaried'],
  ['T048', 2000000, false, 301600, 'FY24-25 ₹20L non-salaried (1.4L+1.5L = 2.9L * 1.04)'],
  ['T049', 1275000, true, 83200, 'FY24-25 ₹12.75L salaried pays ₹83,200 (vs ₹0 in FY25-26)'],
];

for (const [id, gross, salaried, exp, note] of fy2425Cases) {
  const res = computeRegime(
    makeBase({
      financialYear: 'FY 2024-25',
      isSalaried: salaried,
      basicSalary: salaried ? gross : 0,
      businessIncome: salaried ? 0 : gross,
    }),
    'new'
  );
  check(id, 'FY24-25 New Regime', exp, res.totalTaxPayable, note);
}

// =========================================================
// 4. Old Regime Slabs & Age Categories (15 cases)
// =========================================================
check('T050', 'Old <60 Slab', 0, computeRegime(makeBase({ isSalaried: false, businessIncome: 250000 }), 'old').totalTaxPayable);
check('T051', 'Old <60 Rebate', 0, computeRegime(makeBase({ isSalaried: false, businessIncome: 500000 }), 'old').totalTaxPayable);
check('T052', 'Old <60 Salaried Rebate', 0, computeRegime(makeBase({ isSalaried: true, basicSalary: 550000 }), 'old').totalTaxPayable);
check('T053', 'Old <60 Above 5L', 13000, computeRegime(makeBase({ isSalaried: false, businessIncome: 500010 }), 'old').totalTaxPayable, 'No 87A above 5L -> 12502*1.04=13002 -> 13000 u/s 288B');
check('T054', 'Old <60 Exact 10L', 117000, computeRegime(makeBase({ isSalaried: false, businessIncome: 1000000 }), 'old').totalTaxPayable, '12.5k+1L=112.5k*1.04');
check('T055', 'Old <60 Exact 15L', 273000, computeRegime(makeBase({ isSalaried: false, businessIncome: 1500000 }), 'old').totalTaxPayable, '112.5k+150k=262.5k*1.04');

// Senior Citizen 60-79
check('T056', 'Senior 60-79 Zero', 0, computeRegime(makeBase({ ageCategory: 'senior_60_79', isSalaried: false, businessIncome: 300000 }), 'old').totalTaxPayable);
check('T057', 'Senior 60-79 Rebate', 0, computeRegime(makeBase({ ageCategory: 'senior_60_79', isSalaried: false, businessIncome: 500000 }), 'old').totalTaxPayable);
check('T058', 'Senior 60-79 10L', 114400, computeRegime(makeBase({ ageCategory: 'senior_60_79', isSalaried: false, businessIncome: 1000000 }), 'old').totalTaxPayable, '10k+1L=110k*1.04');

// Super Senior 80+
check('T059', 'Super Senior 80+ Zero', 0, computeRegime(makeBase({ ageCategory: 'super_senior_80_plus', isSalaried: false, businessIncome: 500000 }), 'old').totalTaxPayable);
check('T060', 'Super Senior 80+ 10L', 104000, computeRegime(makeBase({ ageCategory: 'super_senior_80_plus', isSalaried: false, businessIncome: 1000000 }), 'old').totalTaxPayable, '1L*1.04');
check('T061', 'Super Senior 80+ 12L', 166400, computeRegime(makeBase({ ageCategory: 'super_senior_80_plus', isSalaried: false, businessIncome: 1200000 }), 'old').totalTaxPayable, '1.6L*1.04');

// Standard deduction comparison
check('T062', 'Std Ded New', 75000, computeRegime(makeBase({ basicSalary: 500000 }), 'new').standardDeduction);
check('T063', 'Std Ded Old', 50000, computeRegime(makeBase({ basicSalary: 500000 }), 'old').standardDeduction);
check('T064', 'Std Ded Capped at Salary', 40000, computeRegime(makeBase({ basicSalary: 40000 }), 'new').standardDeduction);

// =========================================================
// 5. HRA, Deductions & Sector Caps (18 cases)
// =========================================================
const hraMetro = calculateHRAExemption(makeBase({ basicSalary: 1000000, hraReceived: 400000, annualRentPaid: 360000, cityType: 'metro' }));
check('T065', 'HRA Metro', 260000, hraMetro.eligibleExemption, 'min(4L, 2.6L, 5L)');

const hraNonMetro = calculateHRAExemption(makeBase({ basicSalary: 1000000, hraReceived: 450000, annualRentPaid: 600000, cityType: 'non_metro' }));
check('T066', 'HRA Non-Metro', 400000, hraNonMetro.eligibleExemption, 'min(4.5L, 5L, 4L)');

const hraLowRent = calculateHRAExemption(makeBase({ basicSalary: 1000000, hraReceived: 400000, annualRentPaid: 80000, cityType: 'metro' }));
check('T067', 'HRA Rent < 10% Basic', 0, hraLowRent.eligibleExemption);

const hraNonSal = calculateHRAExemption(makeBase({ isSalaried: false, basicSalary: 1000000, hraReceived: 400000, annualRentPaid: 400000 }));
check('T068', 'HRA Non-Salaried', 0, hraNonSal.eligibleExemption);

// 80CCD(2) caps
check('T069', '80CCD(2) New Pvt', 140000, getEmployerNpsCap(makeBase({ basicSalary: 1000000, employmentSector: 'private' }), 'new'));
check('T070', '80CCD(2) Old Pvt', 100000, getEmployerNpsCap(makeBase({ basicSalary: 1000000, employmentSector: 'private' }), 'old'));
check('T071', '80CCD(2) Old Govt', 140000, getEmployerNpsCap(makeBase({ basicSalary: 1000000, employmentSector: 'government' }), 'old'));
check('T072', '80CCD(2) Non-Salaried', 0, getEmployerNpsCap(makeBase({ isSalaried: false, basicSalary: 1000000 }), 'new'));

// 80D caps
check('T073', '80D Below60/NonSr', 50000, getHealthInsuranceCaps(makeBase({ ageCategory: 'below_60', parentsAreSenior: false })).totalCap);
check('T074', '80D Below60/Sr', 75000, getHealthInsuranceCaps(makeBase({ ageCategory: 'below_60', parentsAreSenior: true })).totalCap);
check('T075', '80D Sr/Sr', 100000, getHealthInsuranceCaps(makeBase({ ageCategory: 'senior_60_79', parentsAreSenior: true })).totalCap);

// Statutory deduction capping
const capped = computeRegime(
  makeBase({
    basicSalary: 2000000,
    sec80C: 300000,
    sec80CCD1B: 100000,
    sec24bHomeLoanInterest: 350000,
    professionalTax: 5000,
    sec80DSelf: 80000,
    sec80DParents: 80000,
    parentsAreSenior: true,
    savingsInterest: 30000,
    fdOtherInterest: 80000,
  }),
  'old'
);
check('T076', 'Cap 80C', 150000, capped.sec80CDeduction);
check('T077', 'Cap 80CCD(1B)', 50000, capped.sec80CCD1BDeduction);
check('T078', 'Cap 24(b)', 200000, capped.sec24bDeduction);
check('T079', 'Cap Prof Tax', 2500, capped.professionalTaxDeduction);
check('T080', 'Cap 80D', 75000, capped.sec80DDeduction);
check('T081', 'Cap 80TTA', 10000, capped.sec80TTATB);

// Senior 80TTB covers FD + Savings up to 50k
const srTTB = computeRegime(
  makeBase({ ageCategory: 'senior_60_79', savingsInterest: 20000, fdOtherInterest: 100000 }),
  'old'
);
check('T082', 'Cap 80TTB Senior', 50000, srTTB.sec80TTATB);

// =========================================================
// 6. Regime Comparison Scenarios (8 cases)
// =========================================================
const noDedMid = compareTaxRegimes(makeBase({ basicSalary: 1500000 }));
check('T083', 'No Ded Mid Winner', 'new', noDedMid.recommendedRegime, 'New wins at ₹15L with no deductions');

const heavyDed = compareTaxRegimes(
  makeBase({
    basicSalary: 1400000,
    hraReceived: 500000,
    specialAllowances: 300000,
    annualRentPaid: 520000,
    sec80C: 150000,
    sec80CCD1B: 50000,
    sec80DSelf: 25000,
    sec80DParents: 50000,
    parentsAreSenior: true,
    sec24bHomeLoanInterest: 200000,
    sec80EEducationLoan: 80000,
  })
);
check('T084', 'Heavy Ded Winner', 'old', heavyDed.recommendedRegime, 'Old wins with ₹9.35L+ deductions');
check('T085', 'Heavy Ded Breakeven', 0, heavyDed.breakevenAdditionalDeduction, 'Breakeven is 0 when Old already wins');

const new1275 = compareTaxRegimes(makeBase({ basicSalary: 1275000 }));
check('T086', '₹12.75L Salaried Winner', 'new', new1275.recommendedRegime);
check('T087', '₹12.75L Savings > 0', true, new1275.taxSavings > 100000);

// Breakeven deduction check
const beTest = makeBase({ basicSalary: 2000000 });
const beComp = compareTaxRegimes(beTest);
const beCheck = compareTaxRegimes({ ...beTest, secOtherDeductions: beComp.breakevenAdditionalDeduction });
check(
  'T088',
  'Breakeven Accuracy',
  true,
  beCheck.oldRegime.totalTaxPayable <= beCheck.newRegime.totalTaxPayable,
  'Adding breakeven deduction makes Old <= New'
);

// 80CCD(2) lowers New Regime tax
const base20 = computeRegime(makeBase({ basicSalary: 2000000 }), 'new');
const nps20 = computeRegime(makeBase({ basicSalary: 2000000, sec80CCD2: 200000 }), 'new');
check('T089', '80CCD(2) in New Regime', true, nps20.totalTaxPayable < base20.totalTaxPayable);
check('T090', '80CCD(2) Exact Ded', 200000, nps20.sec80CCD2Deduction);

// =========================================================
// 7. NRI, Special-Rate, Invalid/Edge & Rounding (16 cases)
// =========================================================
const nri12L = computeRegime(makeBase({ isResident: false, isSalaried: false, businessIncome: 1200000 }), 'new');
check('T091', 'NRI No 87A Rebate', 0, nri12L.rebate87A, 'NRIs do not receive Sec 87A rebate');
check('T092', 'NRI Tax > 0 at ₹12L', 62400, nri12L.totalTaxPayable, '₹60k * 1.04 = ₹62,400');

const nriComp = compareTaxRegimes(makeBase({ isResident: false, hasSpecialRateIncome: true, businessIncome: 1000000 }));
check('T093', 'Unsupported Warnings Count', 2, nriComp.unsupportedWarnings.length);

// Negative, NaN, Infinity, Huge values
const negInput = makeBase({ basicSalary: -500000, sec80C: -20000 });
const negIssues = validateTaxInput(negInput);
check('T094', 'Negative Input Flagged', true, negIssues.some((i) => i.field === 'basicSalary' && i.severity === 'error'));
check('T095', 'Negative Clamped to 0', 0, getGrossTotalIncome(negInput));

const nanInput = makeBase({ basicSalary: Number.NaN, hraReceived: Number.POSITIVE_INFINITY });
const nanIssues = validateTaxInput(nanInput);
check('T096', 'NaN Input Flagged', true, nanIssues.some((i) => i.field === 'basicSalary'));
check('T097', 'NaN Safe Gross', 0, getGrossTotalIncome(nanInput));

const hugeInput = makeBase({ basicSalary: 900000000 });
check('T098', 'Huge Input Capped', 500000000, getGrossTotalIncome(hugeInput));
check('T099', 'Huge Input Warning', true, validateTaxInput(hugeInput).some((i) => i.severity === 'warning'));

// Rounding helpers u/s 288A
check('T100', 'Round 288A Down', 1200000, roundToNearestTen(1200004));
check('T101', 'Round 288A Up', 1200010, roundToNearestTen(1200005));
check('T102', 'Round 288A Negative', 0, roundToNearestTen(-50));

// 12-Step breakdown integrity
const stepRes = computeRegime(makeBase({ basicSalary: 1800000, sec80C: 150000, sec80CCD2: 100000 }), 'new');
check('T103', '12-Step Breakdown Count', 12, stepRes.calculationSteps.length);
check('T104', 'Step 1 Gross Match', stepRes.grossTotalIncome, stepRes.calculationSteps[0].amount);
check('T105', 'Step 12 Final Match', stepRes.totalTaxPayable, stepRes.calculationSteps[11].amount);
check('T106', 'FY25-26 Assessment Year', 'AY 2026-27', stepRes.assessmentYear);

const stepRes24 = computeRegime(makeBase({ financialYear: 'FY 2024-25', basicSalary: 1000000 }), 'new');
check('T107', 'FY24-25 Assessment Year', 'AY 2025-26', stepRes24.assessmentYear);

// Old Regime zero tax when deductions exceed gross
const overDed = computeRegime(makeBase({ basicSalary: 400000, sec80C: 150000, sec24bHomeLoanInterest: 200000, sec80DSelf: 25000 }), 'old');
check('T108', 'Taxable Never Negative', 0, overDed.taxableIncome);
check('T109', 'Tax Never Negative', 0, overDed.totalTaxPayable);
check('T110', 'Monthly Take-Home Valid', true, overDed.netMonthlyTakeHome > 0);

// Print report
const passed = results.filter((r) => r.pass).length;
const failed = results.filter((r) => !r.pass);
console.log(`\n=== TAX ENGINE AUTOMATED TEST REPORT ===`);
console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed.length}`);
if (failed.length > 0) {
  console.log('\nFailures:');
  for (const f of failed) {
    console.log(`  FAIL ${f.id} [${f.category}] expected=${f.expected} actual=${f.actual} (${f.note || ''})`);
  }
  process.exit(1);
} else {
  console.log('ALL TEST CASES PASSED.');
}
