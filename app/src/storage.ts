import type { ExamResult, ExamSession } from './types';

const RESULTS_KEY = 'anac-simulador:resultados';
const SESSION_KEY = 'anac-simulador:prova-em-andamento';

export function loadResults(): ExamResult[] {
  try {
    const raw = localStorage.getItem(RESULTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ExamResult[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveResult(result: ExamResult): void {
  const results = loadResults();
  results.unshift(result);
  localStorage.setItem(RESULTS_KEY, JSON.stringify(results));
}

export function deleteResult(id: string): void {
  const results = loadResults().filter((r) => r.id !== id);
  localStorage.setItem(RESULTS_KEY, JSON.stringify(results));
}

export function clearResults(): void {
  localStorage.removeItem(RESULTS_KEY);
}

export function getResult(id: string): ExamResult | undefined {
  return loadResults().find((r) => r.id === id);
}

export function loadSession(): ExamSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ExamSession;
  } catch {
    return null;
  }
}

export function saveSession(session: ExamSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
