"use client";
import { useCallback, useEffect, useState } from "react";
import { Button, Modal } from "@/components/UI";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { fmtBRL } from "@/lib/format";
import type { Debt, Payment, PaymentMatrix, PaymentType } from "@/lib/types";

const MONTH_NAMES = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const TIPO_COLOR: Record<PaymentType, { bg: string; fg: string }> = {
  PARCELA: { bg: "bg-successBg", fg: "text-success" },
  PARCIAL: { bg: "bg-warningBg", fg: "text-warning" },
  AMORTIZACAO: { bg: "bg-infoBg", fg: "text-info" },
  LIQUIDACAO: { bg: "bg-bg", fg: "text-ink" },
  NAO_PAGO: { bg: "bg-dangerBg", fg: "text-danger" },
};
const TIPO_LABEL: Record<PaymentType, string> = {
  PARCELA: "✓",
  PARCIAL: "½",
  AMORTIZACAO: "↓",
  LIQUIDACAO: "★",
  NAO_PAGO: "✗",
};

function resolveCellStatus(debt: Debt, payments: Payment[]): PaymentType | null {
  if (!payments.length) return null;
  const paid = payments
    .filter((p) => p.tipo !== "NAO_PAGO")
    .reduce((acc, p) => acc + Number(p.valorPago || 0), 0);
  if (payments.some((p) => p.tipo === "LIQUIDACAO")) return "LIQUIDACAO";
  if (paid >= Number(debt.parcela || 0) * 0.99 && Number(debt.parcela || 0) > 0) return "PARCELA";
  if (paid > 0 && payments.some((p) => p.tipo === "PARCIAL" || p.tipo === "PARCELA")) return "PARCIAL";
  if (payments.some((p) => p.tipo === "AMORTIZACAO")) return "AMORTIZACAO";
  if (payments.some((p) => p.tipo === "NAO_PAGO")) return "NAO_PAGO";
  return payments[0]?.tipo || null;
}

function paidInCell(payments: Payment[]) {
  return payments.filter((p) => p.tipo !== "NAO_PAGO").reduce((acc, p) => acc + Number(p.valorPago || 0), 0);
}

export default function MesAMesPage() {
  const [ano, setAno] = useState(String(new Date().getFullYear()));
  const [matrix, setMatrix] = useState<PaymentMatrix | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<{
    debt: Debt;
    month: string;
    payments: Payment[];
  } | null>(null);
  const loadAll = useStore((s) => s.loadAll);
  const [message, setMessage] = useState<string | null>(null);
  const [deletePaymentId, setDeletePaymentId] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const m = await (api as any).getPaymentMatrix(ano);
      setMatrix(m);
    } finally {
      setLoading(false);
    }
  }, [ano]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCell = (debt: Debt, month: string) => {
    if (!matrix) return;
    const payments = matrix.cells[`${debt.id}|${month}`] || [];
    if (payments.length === 0) {
      setMessage(
        `Sem registro para ${debt.credor} em ${month}. Use a aba "Dívidas" para registrar.`,
      );
      return;
    }
    setSelected({ debt, month, payments });
  };

  const handleDelete = async (id: string) => {
    try {
      await (api as any).deletePayment(id);
      await loadAll();
      await load();
      setSelected(null);
    } catch (e: any) {
      setMessage("Erro: " + e.message);
    }
  };

  if (loading || !matrix)
    return <p className="text-muted">Carregando matriz…</p>;

  const ativos = matrix.debts.filter((d) => !d.deletedAt);
  const anoNum = parseInt(ano, 10);

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Mês a mês</h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setAno(String(anoNum - 1))}>
            ‹
          </Button>
          <span className="text-lg font-bold w-16 text-center">{ano}</span>
          <Button variant="ghost" onClick={() => setAno(String(anoNum + 1))}>
            ›
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted mb-3">
        ✓ Parcela paga · ½ Parcial · ↓ Amortização · ★ Liquidação · ✗ Não pago ·
        Clique numa célula para detalhes
      </p>

      {ativos.length === 0 ? (
        <p className="text-muted">Cadastre dívidas para ver a matriz.</p>
      ) : (
        <div className="overflow-x-auto bg-card border border-border rounded-lg">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left p-2 sticky left-0 bg-card border-r border-border">
                  Credor
                </th>
                {matrix.months.map((m, i) => (
                  <th
                    key={m}
                    className="p-2 text-center font-bold text-muted text-xs uppercase"
                  >
                    {MONTH_NAMES[i]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ativos.map((d) => (
                <tr key={d.id} className="border-t border-border">
                  <td className="p-2 sticky left-0 bg-card border-r border-border">
                    <div className="font-bold">{d.credor}</div>
                    <div className="text-xs text-muted">
                      Parcela {fmtBRL(d.parcela)}
                    </div>
                  </td>
                  {matrix.months.map((m) => {
                    const payments = matrix.cells[`${d.id}|${m}`] || [];
                    const statusTipo = resolveCellStatus(d, payments);
                    if (!statusTipo) {
                      return (
                        <td key={m} className="text-center p-1">
                          <button
                            onClick={() => handleCell(d, m)}
                            className="w-10 h-10 rounded text-muted hover:bg-bg"
                          >
                            ·
                          </button>
                        </td>
                      );
                    }
                    const { bg, fg } = TIPO_COLOR[statusTipo];
                    const totalPago = paidInCell(payments);
                    return (
                      <td key={m} className="text-center p-1">
                        <button
                          onClick={() => handleCell(d, m)}
                          className={`w-10 h-10 rounded font-bold ${bg} ${fg} hover:opacity-80`}
                          title={`${statusTipo} · ${fmtBRL(totalPago)}`}
                        >
                          {TIPO_LABEL[statusTipo]}
                          {payments.length > 1 && (
                            <span className="text-[9px] block leading-none">
                              ×{payments.length}
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detalhe */}
      {selected && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-30"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-card rounded-lg p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-1">{selected.debt.credor}</h2>
            <div className="text-sm text-muted mb-4">
              Competência {selected.month}
            </div>
            {selected.payments.map((p) => {
              const { fg } = TIPO_COLOR[p.tipo];
              return (
                <div
                  key={p.id}
                  className="border-b border-border py-3 flex justify-between items-start"
                >
                  <div>
                    <div className="font-bold">
                      <span className={fg}>{TIPO_LABEL[p.tipo]}</span> {p.tipo}{" "}
                      · {fmtBRL(p.valorPago)}
                    </div>
                    {p.dataPagamento && (
                      <div className="text-xs text-muted">
                        Pago em {p.dataPagamento}
                      </div>
                    )}
                    {p.desconto > 0 && (
                      <div className="text-xs text-muted">
                        Desconto: {fmtBRL(p.desconto)}
                      </div>
                    )}
                    {p.juros > 0 && (
                      <div className="text-xs text-muted">
                        Juros: {fmtBRL(p.juros)}
                      </div>
                    )}
                    {p.observacao && (
                      <div className="text-xs text-muted">{p.observacao}</div>
                    )}
                  </div>
                  <button
                    onClick={() => setDeletePaymentId(p.id)}
                    className="text-danger hover:bg-dangerBg px-3 py-1 rounded font-bold"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
            <div className="flex justify-end mt-4">
              <Button variant="ghost" onClick={() => setSelected(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
      {deletePaymentId && (
        <Modal
          title="Excluir pagamento"
          onClose={() => setDeletePaymentId(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeletePaymentId(null)}>
                Cancelar
              </Button>

              <Button
                variant="danger"
                onClick={async () => {
                  await handleDelete(deletePaymentId);
                  setDeletePaymentId(null);
                }}
              >
                Excluir
              </Button>
            </>
          }
        >
          <p>
            Excluir este pagamento? O efeito no saldo da dívida será revertido.
          </p>
        </Modal>
      )}
    </>
  );
}
