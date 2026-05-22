'use client';
import { create } from 'zustand';
import type { Account, AuthUser, CardPurchase, Debt, Expense, Income,
  LegalPlan, MinExistencial, Negotiation, Payment, Reminder, LegalAgreement } from './types';
import { api, setToken } from './api';

interface State {
  user: AuthUser | null;
  income: Income | null;
  minExist: MinExistencial | null;
  legal: LegalPlan | null;
  debts: Debt[]; cardPurchases: CardPurchase[]; expenses: Expense[];
  accounts: Account[]; negotiations: Negotiation[]; reminders: Reminder[];
  payments: Payment[]; legalAgreements: LegalAgreement[];
  loaded: boolean;
  loadAll: () => Promise<void>;
  setUser: (u: AuthUser | null) => void;
  logout: () => void;
}

export const useStore = create<State>((set) => ({
  user: null, income: null, minExist: null, legal: null,
  debts: [], cardPurchases: [], expenses: [], accounts: [],
  negotiations: [], reminders: [], payments: [], legalAgreements: [], loaded: false,
  loadAll: async () => {
    const [income, minExist, legal, debts, cardPurchases, expenses, accounts, negotiations, reminders, payments, legalAgreements] =
      await Promise.all([
        api.getIncome().catch(() => null),
        api.getMinExist().catch(() => null),
        api.getLegal().catch(() => null),
        api.listDebts().catch(() => []),
        api.listCardPurchases().catch(() => []),
        api.listExpenses().catch(() => []),
        api.listAccounts().catch(() => []),
        api.listNegotiations().catch(() => []),
        api.listReminders().catch(() => []),
        (api as any).listPayments().catch(() => []),
        api.listLegalAgreements().catch(() => []),
      ]);
    set({ income, minExist, legal, debts, cardPurchases, expenses, accounts, negotiations, reminders, payments, legalAgreements, loaded: true });
  },
  setUser: (u) => set({ user: u }),
  logout: () => {
    setToken(null);
    set({ user: null, loaded: false, income: null, minExist: null, legal: null,
      debts: [], cardPurchases: [], expenses: [], accounts: [], negotiations: [], reminders: [], payments: [], legalAgreements: [] });
    if (typeof window !== 'undefined') window.location.href = '/login';
  },
}));

export function useTotals() {
  const { income, minExist, debts, expenses, payments, legalAgreements } = useStore();
  const competencia = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const n = (v: any) => Number(v || 0);
  const norm = (v: any) => String(v || '').toUpperCase();
  const isDeleted = (x: any) => !!(x?.deletedAt || x?.deleted_at);
  const boolLike = (v: any) => v === true || v === 1 || v === '1' || String(v).toLowerCase() === 'true';
  const me = minExist;
  const totalMinE = me ? n(me.alimentacao)+n(me.transporte)+n(me.agua)+n(me.energia)+n(me.internet)+n(me.saude)+n(me.outros)+n(me.reserva) : 0;
  const liquido = n(income?.liquido);
  const ativos = debts.filter((d) => !isDeleted(d) && !['QUITADO','CANCELADO'].includes(norm(d.status)));
  // Obrigações mensais: PAGAR, NEGOCIAR, NEGOCIADA e ACORDADO entram no painel.
  // JUDICIAL é tratado pelo acordo judicial para não duplicar parcela.
  const pagaveis = ativos.filter((d) => !['PAUSADO','JUDICIAL'].includes(norm(d.status)));
  const totalPagas = pagaveis.reduce((a, d) => a + n(d.parcela), 0);
  const totalPausadas = ativos.filter((d) => ['PAUSADO'].includes(norm(d.status))).reduce((a, d) => a + n(d.parcela), 0);
  const totalNegociadas = ativos.filter((d) => ['NEGOCIAR','ACORDADO','NEGOCIADA'].includes(norm(d.status))).reduce((a, d) => a + n(d.parcela), 0);
  const totalJudicial = legalAgreements.filter((a: any) => !isDeleted(a) && boolLike(a.substituiDividas ?? true)).reduce((a: number, j: any) => a + n(j.parcelaJudicial || (j as any).parcela), 0);
  const totalPrevistoMes = totalPagas + totalJudicial;
  const totalPagoMes = payments.filter((p: any) => !isDeleted(p) && String(p.competencia || '').startsWith(competencia) && norm(p.tipo) !== 'NAO_PAGO').reduce((a: number, p: any) => a + n(p.valorPago), 0);
  const totalGastos = expenses.filter((e: any) => !isDeleted(e) && String(e.data || '').startsWith(competencia)).reduce((a: number, e: any) => a + n(e.valor), 0);
  const totalPendenteMes = Math.max(0, totalPrevistoMes - totalPagoMes);
  const saldoMensal = liquido - totalMinE - totalGastos - totalPendenteMes;
  const capacidade = Math.max(0, liquido - totalMinE - totalGastos);
  const compromet = liquido > 0 ? (totalPendenteMes / liquido) * 100 : 0;
  return { totalMinE, totalPagas: totalPrevistoMes, totalPausadas, totalNegociadas, totalJudicial, totalPagoMes, totalGastos, totalPendenteMes, saldoMensal, capacidade, compromet };
}
