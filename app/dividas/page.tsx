"use client";
import { useState } from "react";
import {
  Card,
  Button,
  Field,
  ProgressBar,
  ConfirmModal,
} from "@/components/UI";
import PaymentModal from "@/components/PaymentModal";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { fmtBRL, cuid } from "@/lib/format";
import type { Debt, DebtStatus, PaymentType } from "@/lib/types";

function validarParcelas(total: number, parcela: number, qtd: number, label = "Dívida") {
  if (total > 0 && parcela > 0 && qtd > 0) {
    const calc = parcela * qtd;
    if (Math.abs(calc - total) > Math.max(0.05, total * 0.01)) {
      alert(`${label}: parcela x quantidade precisa fechar o total. Total: R$ ${total.toFixed(2)}; cálculo: R$ ${calc.toFixed(2)}.`);
      return false;
    }
  }
  return true;
}

const empty: Debt = {
  id: "",
  credor: "",
  tipo: "Empréstimo",
  total: 0,
  parcela: 0,
  vencimento: "",
  status: "PAGAR",
  prioridade: "MEDIA",
  garantia: false,
  observacao: "",
  numeroContrato: "",
  valorTotal: 0,
  taxaJuros: 0,
  qtdParcelas: 0,
  parcelasPagas: 0,
};
const TIPOS = [
  "Empréstimo",
  "Consignado",
  "Cartão",
  "Financiamento",
  "Fintech",
  "Outro",
];

const PAY_ACTIONS: Array<{ tipo: PaymentType; label: string; color: string }> =
  [
    {
      tipo: "PARCELA",
      label: "Pagar parcela",
      color: "border-success text-success hover:bg-successBg",
    },
    {
      tipo: "PARCIAL",
      label: "Pago parcial",
      color: "border-warning text-warning hover:bg-warningBg",
    },
    {
      tipo: "AMORTIZACAO",
      label: "Amortizar",
      color: "border-info text-info hover:bg-infoBg",
    },
    {
      tipo: "LIQUIDACAO",
      label: "Liquidar",
      color: "border-ink text-ink hover:bg-bg",
    },
    {
      tipo: "NAO_PAGO",
      label: "Não paguei",
      color: "border-danger text-danger hover:bg-dangerBg",
    },
  ];

export default function DividasPage() {
  const { debts, loadAll } = useStore();
  const [editing, setEditing] = useState<Debt | null>(null);
  const [paymentCtx, setPaymentCtx] = useState<{
    debt: Debt;
    tipo: PaymentType;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const ativos = debts.filter((d) => !d.deletedAt);

  const openEdit = (d?: Debt) =>
    setEditing(d ? { ...d } : { ...empty, id: cuid() });

  const save = async () => {
    if (!editing) return;
    if (!editing.credor.trim()) return alert("Informe o credor");
    const total = Number(editing.total || 0);
    const qtdParcelas = parseInt(String(editing.qtdParcelas || 0), 10) || 0;
    const parcelasPagas = parseInt(String(editing.parcelasPagas || 0), 10) || 0;
    const parcelaCalc = Number(editing.parcela || 0) > 0 ? Number(editing.parcela || 0) : (total > 0 && qtdParcelas > 0 ? Math.round((total / qtdParcelas) * 100) / 100 : 0);
    if (total > 0 && parcelaCalc > 0 && qtdParcelas > 0 && Math.abs(parcelaCalc * qtdParcelas - total) > 0.05) {
      alert(`Valor da parcela x quantidade de parcelas precisa fechar o total. Total: R$ ${total.toFixed(2)}; cálculo: R$ ${(parcelaCalc * qtdParcelas).toFixed(2)}.`);
      return;
    }
    const payload = {
      credor: editing.credor || "",
      tipo: editing.tipo || "Empréstimo",
      total,
      valorTotal: Number(editing.valorTotal || editing.total || 0),
      parcela: parcelaCalc,
      vencimento: editing.vencimento || "",
      status: total <= 0 || (qtdParcelas > 0 && parcelasPagas >= qtdParcelas) ? "QUITADO" : editing.status || "PAGAR",
      prioridade: editing.prioridade || "MEDIA",
      garantia: !!editing.garantia,
      observacao: editing.observacao || "",
      numeroContrato: editing.numeroContrato || "",
      taxaJuros: Number(editing.taxaJuros || 0),
      qtdParcelas,
      parcelasPagas,
    };
    if (debts.find((d) => d.id === editing.id && !d.deletedAt)) {
      await api.updateDebt(editing.id, payload);
    } else {
      await api.createDebt(payload);
    }
    await loadAll();
    setEditing(null);
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await api.deleteDebt(deleteTarget.id);
    setDeleteTarget(null);
    await loadAll();
  };

  const statusColor: Record<DebtStatus, string> = {
    PAGAR: "bg-dangerBg text-danger",
    NEGOCIAR: "bg-warningBg text-warning",
    PAUSADO: "bg-gray-200 text-gray-700",
    QUITADO: "bg-successBg text-success",
    JUDICIAL: "bg-infoBg text-info",
    ACORDADO: "bg-warningBg text-warning",
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Dívidas</h1>
        <Button onClick={() => openEdit()}>+ Nova</Button>
      </div>

      {ativos.map((d) => (
        <Card key={d.id}>
          <div className="flex justify-between items-start">
            <div>
              <div className="font-bold">{d.credor}</div>
              <div className="text-xs text-muted">
                {d.tipo}
                {d.numeroContrato ? ` · Contrato ${d.numeroContrato}` : ""}
              </div>
            </div>
            <span
              className={`text-white text-xs font-bold px-2 py-1 rounded-full ${statusColor[d.status]}`}
            >
              {d.status}
            </span>
          </div>
          <div className="flex mt-3">
            <div className="flex-1">
              <div className="text-xs text-muted">Parcela</div>
              <div className="font-bold">{fmtBRL(d.parcela)}</div>
            </div>
            <div className="flex-1">
              <div className="text-xs text-muted">Saldo devedor</div>
              <div className="font-bold">{fmtBRL(d.total)}</div>
            </div>
            <div className="flex-1">
              <div className="text-xs text-muted">Juros a.m.</div>
              <div className="font-bold">{d.taxaJuros.toFixed(2)}%</div>
            </div>
          </div>
          {d.qtdParcelas > 0 && (
            <div className="mt-3">
              <ProgressBar
                value={d.parcelasPagas}
                max={d.qtdParcelas}
                label="Parcelas pagas"
              />
            </div>
          )}

          {/* Botões de pagamento */}
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-border">
            {PAY_ACTIONS.map(({ tipo, label, color }) => (
              <button
                key={tipo}
                onClick={() => setPaymentCtx({ debt: d, tipo })}
                className={`text-xs font-bold border rounded-full px-3 py-1 transition ${color}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mt-3">
            <Button variant="ghost" onClick={() => openEdit(d)}>
              Editar
            </Button>
            <Button variant="danger" onClick={() => setDeleteTarget(d)}>
              Excluir
            </Button>
          </div>
        </Card>
      ))}

      {/* Modal de edição */}
      {editing && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-20"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-card rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-4">
              {debts.find((x) => x.id === editing.id)
                ? "Editar dívida"
                : "Nova dívida"}
            </h2>
            <Field
              label="Credor"
              value={editing.credor}
              onChange={(v: string) => setEditing({ ...editing, credor: v })}
            />
            <label className="block mb-3">
              <div className="text-xs text-muted mb-1">Tipo</div>
              <select
                className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                value={editing.tipo}
                onChange={(e) =>
                  setEditing({ ...editing, tipo: e.target.value })
                }
              >
                {TIPOS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <Field
              label="Nº do contrato"
              value={editing.numeroContrato}
              onChange={(v: string) =>
                setEditing({ ...editing, numeroContrato: v })
              }
            />
            <Field
              label="Valor total contratado (R$)"
              type="number"
              value={editing.valorTotal}
              onChange={(v: string) =>
                setEditing({ ...editing, valorTotal: parseFloat(v) || 0 })
              }
            />
            <Field
              label="Saldo devedor atual (R$)"
              type="number"
              value={editing.total}
              onChange={(v: string) =>
                setEditing({ ...editing, total: parseFloat(v) || 0 })
              }
            />
            <Field
              label="Taxa de juros (% a.m.)"
              type="number"
              value={editing.taxaJuros}
              onChange={(v: string) =>
                setEditing({ ...editing, taxaJuros: parseFloat(v) || 0 })
              }
            />
            <Field
              label="Valor da parcela (R$)"
              type="number"
              value={editing.parcela}
              onChange={(v: string) =>
                setEditing({ ...editing, parcela: parseFloat(v) || 0 })
              }
            />
            <div className="flex gap-2">
              <Field
                label="Qtd parcelas"
                type="number"
                value={editing.qtdParcelas}
                onChange={(v: string) =>
                  setEditing({ ...editing, qtdParcelas: parseInt(v) || 0 })
                }
              />
              <Field
                label="Parcelas pagas"
                type="number"
                value={editing.parcelasPagas}
                onChange={(v: string) =>
                  setEditing({ ...editing, parcelasPagas: parseInt(v) || 0 })
                }
              />
            </div>
            <Field
              label="Vencimento"
              value={editing.vencimento}
              onChange={(v: string) =>
                setEditing({ ...editing, vencimento: v })
              }
            />
            <label className="block mb-3">
              <div className="text-xs text-muted mb-1">Status</div>
              <select
                className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as DebtStatus,
                  })
                }
              >
                {(
                  ["PAGAR", "NEGOCIAR", "PAUSADO", "QUITADO"] as DebtStatus[]
                ).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 mb-3 text-sm">
              <input
                type="checkbox"
                checked={editing.garantia}
                onChange={(e) =>
                  setEditing({ ...editing, garantia: e.target.checked })
                }
              />
              Possui garantia real (imóvel/veículo)
            </label>
            <div className="flex gap-2 justify-end mt-4">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button onClick={save}>Salvar</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Excluir dívida"
        message={
          deleteTarget
            ? `Excluir "${deleteTarget.credor}"? Pagamentos associados também serão removidos.`
            : ""
        }
        confirmLabel="Excluir"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />

      {/* Modal de pagamento */}
      {paymentCtx && (
        <PaymentModal
          debt={paymentCtx.debt}
          tipo={paymentCtx.tipo}
          onClose={() => setPaymentCtx(null)}
          onDone={loadAll}
        />
      )}
   </>
  );
}
