'use client';
import { api } from './api';

const LAST_SYNC_KEY = 'crf_last_sync';
const PENDING_KEY = 'crf_pending_changes';
const AUTO_SYNC_INTERVAL_MS = 5 * 60 * 1000; // 5 minutos

export function getLastSync(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(LAST_SYNC_KEY);
}
function setLastSync(iso: string) {
  if (typeof window !== 'undefined') localStorage.setItem(LAST_SYNC_KEY, iso);
}

/**
 * Pending changes ficam acumulados localmente quando o usuário edita offline.
 * Estrutura: { income?, minExist?, legal?, debts:[], cardPurchases:[], ... }
 * Como a página chama a API diretamente, o sync local apenas garante que tudo
 * está alinhado: fazemos um sync vazio para puxar mudanças do servidor.
 */
function readPending() {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '{}'); } catch { return {}; }
}
export function clearPending() {
  if (typeof window !== 'undefined') localStorage.removeItem(PENDING_KEY);
}

/** Faz sync (push + pull) com o backend. */
export async function syncNow(): Promise<void> {
  const push = readPending();
  const since = getLastSync();
  const r = await api.sync(since, push);
  clearPending();
  setLastSync(r.now);
}

let autoSyncTimer: ReturnType<typeof setInterval> | null = null;
export function startAutoSync() {
  if (typeof window === 'undefined') return;
  if (autoSyncTimer) return;
  // sync ao abrir
  syncNow().catch(() => {});
  autoSyncTimer = setInterval(() => syncNow().catch(() => {}), AUTO_SYNC_INTERVAL_MS);
}
export function stopAutoSync() {
  if (autoSyncTimer) { clearInterval(autoSyncTimer); autoSyncTimer = null; }
}
