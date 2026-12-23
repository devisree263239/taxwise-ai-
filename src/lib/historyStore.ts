import type { FinancialYear, Regime, TaxInput } from './taxEngine';

export interface HistoryEntry {
  id: string;
  timestamp: string;
  planName: string;
  financialYear: FinancialYear;
  grossTotalIncome: number;
  newRegimeTax: number;
  oldRegimeTax: number;
  recommendedRegime: Regime;
  taxSavings: number;
  snapshot: TaxInput;
}

const HISTORY_KEY = 'taxwise_recent_history_v1';
const CHAT_KEY = 'taxwise_chat_history_v1';
const MAX_HISTORY = 8;

function canUseStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__taxwise_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function loadRecentHistory(): HistoryEntry[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

export function pushRecentHistory(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): HistoryEntry[] {
  if (!canUseStorage()) return [];
  try {
    const existing = loadRecentHistory();
    const isDuplicate =
      existing.length > 0 &&
      existing[0].planName === entry.planName &&
      existing[0].grossTotalIncome === entry.grossTotalIncome &&
      existing[0].newRegimeTax === entry.newRegimeTax &&
      existing[0].oldRegimeTax === entry.oldRegimeTax &&
      existing[0].financialYear === entry.financialYear;
    if (isDuplicate) return existing;

    const next: HistoryEntry[] = [
      {
        ...entry,
        id: `h_${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
      ...existing,
    ].slice(0, MAX_HISTORY);

    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearRecentHistory(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadLocalChat<T>(fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(CHAT_KEY);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveLocalChat<T>(value: T): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(CHAT_KEY, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalChat(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(CHAT_KEY);
  } catch {
    // ignore
  }
}
