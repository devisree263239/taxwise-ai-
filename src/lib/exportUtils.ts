import { compareTaxRegimes, type TaxInput } from './taxEngine';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTaxCsv(input: TaxInput): void {
  const comp = compareTaxRegimes(input);
  const rows: Array<[string, string | number, string | number]> = [
    [`Metric / Component (${comp.financialYear} / ${comp.assessmentYear})`, 'New Tax Regime (INR)', 'Old Tax Regime (INR)'],
    ['Plan Name', input.planName, input.planName],
    ['Gross Total Income', comp.newRegime.grossTotalIncome, comp.oldRegime.grossTotalIncome],
    ['Standard Deduction', comp.newRegime.standardDeduction, comp.oldRegime.standardDeduction],
    ['HRA Exemption', comp.newRegime.hraExemption, comp.oldRegime.hraExemption],
    ['Professional Tax (Sec 16(iii))', comp.newRegime.professionalTaxDeduction, comp.oldRegime.professionalTaxDeduction],
    ['Home Loan Interest (Sec 24(b))', comp.newRegime.sec24bDeduction, comp.oldRegime.sec24bDeduction],
    ['Section 80C', comp.newRegime.sec80CDeduction, comp.oldRegime.sec80CDeduction],
    ['Section 80CCD(1B) Self NPS', comp.newRegime.sec80CCD1BDeduction, comp.oldRegime.sec80CCD1BDeduction],
    ['Section 80CCD(2) Employer NPS', comp.newRegime.sec80CCD2Deduction, comp.oldRegime.sec80CCD2Deduction],
    ['Section 80D Health Insurance', comp.newRegime.sec80DDeduction, comp.oldRegime.sec80DDeduction],
    ['Section 80E Education Loan', comp.newRegime.sec80EDeduction, comp.oldRegime.sec80EDeduction],
    ['Section 80G Donations', comp.newRegime.sec80GDeduction, comp.oldRegime.sec80GDeduction],
    ['Section 80TTA / 80TTB', comp.newRegime.sec80TTATB, comp.oldRegime.sec80TTATB],
    ['Other Eligible Deductions', comp.newRegime.secOtherDeduction, comp.oldRegime.secOtherDeduction],
    ['Total Deductions & Exemptions', comp.newRegime.totalDeductionsAndExemptions, comp.oldRegime.totalDeductionsAndExemptions],
    ['Taxable Income (Rounded u/s 288A)', comp.newRegime.roundedTaxableIncome, comp.oldRegime.roundedTaxableIncome],
    ['Base Slab Tax', comp.newRegime.baseTax, comp.oldRegime.baseTax],
    ['Rebate u/s 87A', -comp.newRegime.rebate87A, -comp.oldRegime.rebate87A],
    ['Marginal Relief (87A)', -comp.newRegime.marginalRelief87A, -comp.oldRegime.marginalRelief87A],
    ['Surcharge (net of relief)', comp.newRegime.surcharge - comp.newRegime.surchargeMarginalRelief, comp.oldRegime.surcharge - comp.oldRegime.surchargeMarginalRelief],
    ['Health & Education Cess (4%)', comp.newRegime.healthAndEducationCess, comp.oldRegime.healthAndEducationCess],
    ['Total Tax Payable (Rounded u/s 288B)', comp.newRegime.totalTaxPayable, comp.oldRegime.totalTaxPayable],
    ['Effective Tax Rate (%)', comp.newRegime.effectiveTaxRate.toFixed(2), comp.oldRegime.effectiveTaxRate.toFixed(2)],
    ['Estimated Net Annual Take-Home', comp.newRegime.netAnnualTakeHome, comp.oldRegime.netAnnualTakeHome],
    ['Estimated Net Monthly Take-Home', comp.newRegime.netMonthlyTakeHome, comp.oldRegime.netMonthlyTakeHome],
    ['Recommended Regime', comp.recommendedRegime === 'new' ? 'New Tax Regime' : 'Old Tax Regime', `Saves ₹${comp.taxSavings.toLocaleString('en-IN')}`],
  ];

  const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `taxwise-report-${comp.financialYear.toLowerCase().replace(/\s+/g, '-')}-${input.planName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'plan'}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadTaxJson(input: TaxInput): void {
  const comp = compareTaxRegimes(input);
  const payload = {
    financialYear: comp.financialYear,
    assessmentYear: comp.assessmentYear,
    exportedAt: new Date().toISOString(),
    input,
    summary: {
      recommendedRegime: comp.recommendedRegime,
      taxSavings: comp.taxSavings,
      newRegimeTax: comp.newRegime.totalTaxPayable,
      oldRegimeTax: comp.oldRegime.totalTaxPayable,
      breakevenAdditionalDeduction: comp.breakevenAdditionalDeduction,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `taxwise-snapshot-${comp.financialYear.toLowerCase().replace(/\s+/g, '-')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
