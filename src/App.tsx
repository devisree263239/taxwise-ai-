import { useEffect, useMemo, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Menu, Printer, Bookmark } from 'lucide-react';
import {
  auth,
  createTaxPlan,
  deleteTaxPlan,
  listTaxPlans,
  signInWithGoogle,
  signOutUser,
  testConnection,
  type SavedTaxPlan,
} from './firebase';
import {
  compareTaxRegimes,
  DEFAULT_TAX_INPUT,
  formatINR,
  type FinancialYear,
  type TaxInput,
} from './lib/taxEngine';
import {
  loadRecentHistory,
  pushRecentHistory,
  clearRecentHistory,
  type HistoryEntry,
} from './lib/historyStore';
import { Sidebar, type NavSection } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { CalculatorView } from './components/CalculatorView';
import { OptimiserView } from './components/OptimiserView';
import { AiAdvisorView } from './components/AiAdvisorView';
import { ReportsView } from './components/ReportsView';
import { TaxGuideView } from './components/TaxGuideView';
import { ErrorBoundary } from './components/ErrorBoundary';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Dashboard',
  calculator: 'Tax Calculator',
  optimiser: 'Optimiser',
  advisor: 'TaxWise AI Chat',
  reports: 'Saved & Reports',
  guide: 'Tax Guide',
};

function WorkspaceApp() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [taxInput, setTaxInput] = useState<TaxInput>(DEFAULT_TAX_INPUT);
  const [recentHistory, setRecentHistory] = useState<HistoryEntry[]>(() => loadRecentHistory());

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [savedPlans, setSavedPlans] = useState<SavedTaxPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [savingBusy, setSavingBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const comparison = useMemo(() => compareTaxRegimes(taxInput), [taxInput]);

  // Debounced safe local history tracking
  useEffect(() => {
    const timer = setTimeout(() => {
      const updated = pushRecentHistory({
        planName: taxInput.planName,
        financialYear: comparison.financialYear,
        grossTotalIncome: comparison.newRegime.grossTotalIncome,
        newRegimeTax: comparison.newRegime.totalTaxPayable,
        oldRegimeTax: comparison.oldRegime.totalTaxPayable,
        recommendedRegime: comparison.recommendedRegime,
        taxSavings: comparison.taxSavings,
        snapshot: taxInput,
      });
      if (updated.length > 0) {
        setRecentHistory(updated);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [taxInput, comparison]);

  const showNotice = useCallback((type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4000);
  }, []);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const refreshSavedPlans = useCallback(async (uid: string) => {
    setPlansLoading(true);
    try {
      const plans = await listTaxPlans(uid);
      setSavedPlans(plans);
    } catch {
      showNotice('err', 'Unable to load saved plans right now.');
    } finally {
      setPlansLoading(false);
    }
  }, [showNotice]);

  useEffect(() => {
    if (!authReady) return;
    if (user?.uid) {
      refreshSavedPlans(user.uid);
    } else {
      setSavedPlans([]);
    }
  }, [authReady, user?.uid, refreshSavedPlans]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showNotice('ok', 'Signed in successfully.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        showNotice('err', msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      setSavedPlans([]);
      showNotice('ok', 'Signed out.');
    } catch {
      showNotice('err', 'Unable to sign out.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSavePlan = async (planName: string) => {
    if (!user) {
      setActiveSection('reports');
      return;
    }
    setSavingBusy(true);
    try {
      const updatedInput: TaxInput = { ...taxInput, planName };
      setTaxInput(updatedInput);
      await createTaxPlan(user.uid, updatedInput);
      await refreshSavedPlans(user.uid);
      showNotice('ok', `Saved "${planName}" to your account.`);
    } catch {
      showNotice('err', 'Could not save plan. Verify your account email is verified.');
    } finally {
      setSavingBusy(false);
    }
  };

  const handleLoadPlan = (plan: SavedTaxPlan) => {
    setTaxInput({
      planName: plan.planName,
      financialYear: plan.financialYear === 'FY 2024-25' ? 'FY 2024-25' : 'FY 2025-26',
      ageCategory: plan.ageCategory,
      isSalaried: plan.isSalaried,
      employmentSector: plan.employmentSector,
      cityType: plan.cityType,
      isResident: true,
      hasSpecialRateIncome: false,
      basicSalary: plan.basicSalary,
      hraReceived: plan.hraReceived,
      specialAllowances: plan.specialAllowances,
      savingsInterest: plan.savingsInterest,
      fdOtherInterest: plan.fdOtherInterest,
      rentalIncomeNet: plan.rentalIncomeNet,
      businessIncome: plan.businessIncome,
      otherTaxableIncome: plan.otherTaxableIncome,
      annualRentPaid: plan.annualRentPaid,
      professionalTax: plan.professionalTax,
      sec80C: plan.sec80C,
      sec80CCD1B: plan.sec80CCD1B,
      sec80CCD2: plan.sec80CCD2,
      sec80DSelf: plan.sec80DSelf,
      sec80DParents: plan.sec80DParents,
      parentsAreSenior: plan.parentsAreSenior,
      sec24bHomeLoanInterest: plan.sec24bHomeLoanInterest,
      sec80EEducationLoan: plan.sec80EEducationLoan,
      sec80GDonations: plan.sec80GDonations,
      secOtherDeductions: plan.secOtherDeductions,
    });
    setActiveSection('overview');
    showNotice('ok', `Loaded "${plan.planName}".`);
  };

  const handleChangeFinancialYear = useCallback(
    (fy: FinancialYear) => {
      setTaxInput((prev) => ({ ...prev, financialYear: fy }));
      showNotice('ok', `Switched tax rules to ${fy}.`);
    },
    [showNotice]
  );

  const handleRestoreHistory = useCallback(
    (entry: HistoryEntry) => {
      setTaxInput(entry.snapshot);
      showNotice('ok', `Restored calculation: ${entry.planName}.`);
    },
    [showNotice]
  );

  const handleClearHistory = useCallback(() => {
    clearRecentHistory();
    setRecentHistory([]);
    showNotice('ok', 'Recent local history cleared.');
  }, [showNotice]);

  const handleDeletePlan = async (planId: string) => {
    if (!user) return;
    try {
      await deleteTaxPlan(user.uid, planId);
      setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
      showNotice('ok', 'Scenario deleted.');
    } catch {
      showNotice('err', 'Unable to delete scenario.');
    }
  };

  const handlePrimarySaveClick = () => {
    if (user) {
      handleSavePlan(taxInput.planName);
    } else {
      setActiveSection('reports');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f6f7f9] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        user={user}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        financialYear={comparison.financialYear}
        assessmentYear={comparison.assessmentYear}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean SaaS Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <span className="text-slate-500 hidden sm:inline">{comparison.financialYear}</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-medium text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap mr-1">
              Optimal: {comparison.recommendedRegime === 'new' ? 'New' : 'Old'} · {formatINR(Math.min(comparison.newRegime.totalTaxPayable, comparison.oldRegime.totalTaxPayable))}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveSection('reports');
                setTimeout(() => window.print(), 100);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={handlePrimarySaveClick}
              disabled={savingBusy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {user ? (savingBusy ? 'Saving…' : 'Save Plan') : 'Save & Reports'}
            </button>
          </div>
        </header>

        {/* Inline Toast Banner */}
        {notice && (
          <div className="px-4 sm:px-8 pt-4 no-print">
            <div
              role="status"
              className={`max-w-7xl mx-auto px-4 py-2.5 rounded-lg text-xs font-medium border ${
                notice.type === 'ok'
                  ? 'bg-teal-50 border-teal-200 text-teal-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {notice.text}
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 border-[#0f0f2b]">
          {activeSection === 'overview' && (
            <OverviewView
              input={taxInput}
              comparison={comparison}
              recentHistory={recentHistory}
              onSelectPersona={(persona) => {
                setTaxInput(persona);
                showNotice('ok', `Loaded sample scenario: ${persona.planName}.`);
              }}
              onChangeFinancialYear={handleChangeFinancialYear}
              onRestoreHistory={handleRestoreHistory}
              onClearHistory={handleClearHistory}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'calculator' && (
            <CalculatorView
              input={taxInput}
              comparison={comparison}
              onChange={setTaxInput}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'optimiser' && (
            <OptimiserView
              input={taxInput}
              comparison={comparison}
              onApply={(next) => {
                setTaxInput(next);
                showNotice('ok', 'Simulated deductions applied to calculator.');
              }}
              onOpenAdvisor={() => setActiveSection('advisor')}
            />
          )}

          {activeSection === 'advisor' && (
            <AiAdvisorView
              input={taxInput}
              comparison={comparison}
              onApplyParsedInput={(next) => {
                setTaxInput(next);
                showNotice('ok', 'AI-extracted profile applied to your tax calculator.');
              }}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              user={user}
              authBusy={authBusy}
              onSignIn={handleSignIn}
              input={taxInput}
              comparison={comparison}
              savedPlans={savedPlans}
              plansLoading={plansLoading}
              savingBusy={savingBusy}
              onSaveCurrentPlan={handleSavePlan}
              onLoadPlan={handleLoadPlan}
              onDeletePlan={handleDeletePlan}
            />
          )}

          {activeSection === 'guide' && <TaxGuideView />}
        </main>

        <footer className="px-4 sm:px-8 py-5 border-t border-slate-200/80 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2 no-print">
          <span>TaxWise AI · {comparison.financialYear} ({comparison.assessmentYear}) Indian Income Tax Planning</span>
          <span>Educational estimates only · Verify with a Chartered Accountant before filing ITR</span>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
