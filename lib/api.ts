const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://backend-financeiro-ozii.onrender.com";
const TOKEN_KEY = "crf_token";

export function setToken(t: string | null) {
  if (typeof window === "undefined") return;
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

async function request<T>(
  method: string,
  path: string,
  body?: any,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const tok = getToken();
  if (tok) headers.Authorization = `Bearer ${tok}`;
  const r = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    cache: "no-store",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) {
    setToken(null);
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Não autenticado");
  }
  if (!r.ok) throw new Error(await r.text());
  if (r.status === 204) return undefined as any;
  return r.json();
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>("POST", "/auth/login", {
      email,
      password,
    }),
  me: () => request<any>("GET", "/auth/me"),
  listUsers: () => request<any[]>("GET", "/auth/users"),
  createUser: (data: any) => request<any>("POST", "/auth/users", data),
  updateUser: (id: string, data: any) =>
    request<any>("PUT", `/auth/users/${id}`, data),
  deleteUser: (id: string) => request<any>("DELETE", `/auth/users/${id}`),
  listSessions: () => request<any[]>("GET", "/auth/sessions"),
  getIncome: () => request<any>("GET", "/income"),
  putIncome: (data: any) => request<any>("PUT", "/income", data),
  getMinExist: () => request<any>("GET", "/minexist"),
  putMinExist: (data: any) => request<any>("PUT", "/minexist", data),
  getLegal: () => request<any>("GET", "/legal"),
  putLegal: (data: any) => request<any>("PUT", "/legal", data),
  listDebts: () => request<any[]>("GET", "/debts"),
  createDebt: (d: any) => request<any>("POST", "/debts", d),
  updateDebt: (id: string, d: any) => request<any>("PUT", `/debts/${id}`, d),
  deleteDebt: (id: string) => request<any>("DELETE", `/debts/${id}`),
  listCardPurchases: () => request<any[]>("GET", "/card-purchases"),
  createCardPurchase: (d: any) => request<any>("POST", "/card-purchases", d),
  updateCardPurchase: (id: string, d: any) =>
    request<any>("PUT", `/card-purchases/${id}`, d),
  deleteCardPurchase: (id: string) =>
    request<any>("DELETE", `/card-purchases/${id}`),
  listExpenses: () => request<any[]>("GET", "/expenses"),
  createExpense: (d: any) => request<any>("POST", "/expenses", d),
  updateExpense: (id: string, d: any) =>
    request<any>("PUT", `/expenses/${id}`, d),
  deleteExpense: (id: string) => request<any>("DELETE", `/expenses/${id}`),
  listAccounts: () => request<any[]>("GET", "/accounts"),
  createAccount: (d: any) => request<any>("POST", "/accounts", d),
  updateAccount: (id: string, d: any) =>
    request<any>("PUT", `/accounts/${id}`, d),
  deleteAccount: (id: string) => request<any>("DELETE", `/accounts/${id}`),
  listNegotiations: () => request<any[]>("GET", "/negotiations"),
  createNegotiation: (d: any) => request<any>("POST", "/negotiations", d),
  updateNegotiation: (id: string, d: any) =>
    request<any>("PUT", `/negotiations/${id}`, d),
  deleteNegotiation: (id: string) =>
    request<any>("DELETE", `/negotiations/${id}`),

  listAgreements: () => request<any[]>("GET", "/agreements"),
  createAgreement: (d: any) => request<any>("POST", "/agreements", d),
  updateAgreement: (id: string, d: any) =>
    request<any>("PUT", `/agreements/${id}`, d),
  deleteAgreement: (id: string) => request<any>("DELETE", `/agreements/${id}`),
  listLegalAgreements: () => request<any[]>("GET", "/legal-agreements"),
  createLegalAgreement: (d: any) =>
    request<any>("POST", "/legal-agreements", d),
  updateLegalAgreement: (id: string, d: any) =>
    request<any>("PUT", `/legal-agreements/${id}`, d),
  deleteLegalAgreement: (id: string) =>
    request<any>("DELETE", `/legal-agreements/${id}`),
  listTaxReports: () => request<any[]>("GET", "/tax-reports"),
  createTaxReport: (d: any) => request<any>("POST", "/tax-reports", d),
  updateTaxReport: (id: string, d: any) =>
    request<any>("PUT", `/tax-reports/${id}`, d),
  deleteTaxReport: (id: string) => request<any>("DELETE", `/tax-reports/${id}`),
  listReminders: () => request<any[]>("GET", "/reminders"),
  createReminder: (d: any) => request<any>("POST", "/reminders", d),
  updateReminder: (id: string, d: any) =>
    request<any>("PUT", `/reminders/${id}`, d),
  deleteReminder: (id: string) => request<any>("DELETE", `/reminders/${id}`),
  sync: (since: string | null, push: any) =>
    request<{ now: string; pull: any }>("POST", "/sync", { since, push }),
};

// User management aliases kept outside the object as HMR-safe fallbacks.
// This prevents older pages/chunks from failing with "api.updateUser/deleteUser is not a function".
(api as any).listUsers =
  (api as any).listUsers || (() => request<any[]>("GET", "/auth/users"));
(api as any).createUser =
  (api as any).createUser ||
  ((data: any) => request<any>("POST", "/auth/users", data));
(api as any).updateUser =
  (api as any).updateUser ||
  ((id: string, data: any) => request<any>("PUT", `/auth/users/${id}`, data));
(api as any).deleteUser =
  (api as any).deleteUser ||
  ((id: string) => request<any>("DELETE", `/auth/users/${id}`));
(api as any).listSessions =
  (api as any).listSessions || (() => request<any[]>("GET", "/auth/sessions"));

// === Payments ===
(api as any).listPayments = (params?: {
  debtId?: string;
  competencia?: string;
  ano?: string;
}) => {
  const q = new URLSearchParams();
  if (params?.debtId) q.set("debtId", params.debtId);
  if (params?.competencia) q.set("competencia", params.competencia);
  if (params?.ano) q.set("ano", params.ano);
  const qs = q.toString();
  return request<any[]>("GET", `/payments${qs ? "?" + qs : ""}`);
};
(api as any).createPayment = (data: any) =>
  request<any>("POST", "/payments", data);
(api as any).deletePayment = (id: string) =>
  request<any>("DELETE", `/payments/${id}`);

(api as any).listPaymentsByDebt = (competencia?: string) =>
  request<any[]>(
    "GET",
    `/payments/by-debt${competencia ? `?competencia=${competencia}` : ""}`,
  );
(api as any).amortizePayment = (data: any) =>
  request<any>("POST", "/payments/amortize", data);

(api as any).getPaymentMatrix = (ano: string) =>
  request<any>("GET", `/payments/matrix?ano=${ano}`);

// === Resumo do mês (situação por dívida) ===
(api as any).getPaymentSummary = (competencia: string) =>
  request<{
    competencia: string;
    totalPrevisto: number;
    totalPago: number;
    debts: Array<{
      debtId: string;
      credor: string;
      previsto: number;
      pago: number;
      situacao:
        | "PAGO"
        | "PARCIAL"
        | "ATRASADO"
        | "NAO_PAGO"
        | "PENDENTE"
        | "QUITADO";
      payments: any[];
    }>;
  }>("GET", `/payments/summary?competencia=${competencia}`);

(api as any).getOverdue = (months: number = 6) =>
  request<{
    months: string[];
    overdue: Array<{
      debtId: string;
      credor: string;
      parcela: number;
      mesesEmAtraso: string[];
    }>;
  }>("GET", `/payments/overdue?months=${months}`);

// === Dashboard ===
(api as any).getDashboardMonthly = (competencia?: string) =>
  request<any>(
    "GET",
    `/dashboard/monthly${competencia ? `?competencia=${competencia}` : ""}`,
  );
(api as any).getAtrasos = () => request<any>("GET", "/dashboard/atrasos");

(api as any).getPaymentsSummary = (comp: string) =>
  request<{
    competencia: string;
    totalPrevisto: number;
    totalPago: number;
    debts: any[];
  }>("GET", `/payments/summary?competencia=${comp}`);
(api as any).getPaymentsOverdue = (months = 6) =>
  request<{ months: string[]; overdue: any[] }>(
    "GET",
    `/payments/overdue?months=${months}`,
  );
