export const fmtBRL = (n: number | null | undefined): string => {
  const v = Number(n) || 0;
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
};
export const fmtPct = (n: number): string =>
  `${(Math.round(n * 10) / 10).toFixed(1).replace('.', ',')}%`;
export const todayISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export const cuid = (): string =>
  'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
