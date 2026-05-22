"use client";
import { useState } from "react";
import { Card, Button, Field, ConfirmModal } from "@/components/UI";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { fmtBRL, todayISO, cuid } from "@/lib/format";
import type { Expense, PaymentMethod } from "@/lib/types";

const CATS = [
  "Alimentação",
  "Transporte",
  "Lazer",
  "Saúde",
  "Casa",
  "Vestuário",
  "Educação",
  "Outros",
];
const FORMAS: PaymentMethod[] = [
  "Dinheiro",
  "Pix",
  "Débito",
  "Crédito",
  "Boleto",
  "Outro",
];

const empty: Expense = {
  id: "",
  data: todayISO(),
  descricao: "",
  categoria: "Alimentação",
  valor: 0,
  formaPagamento: "Pix",
  accountId: null,
  parcelado: false,
  qtdParcelas: 1,
  cardPurchaseId: null,
  observacao: "",
};

export default function GastosPage() {
  const { expenses, accounts, debts, loadAll } = useStore();
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const ativos = expenses
    .filter((e) => !e.deletedAt)
    .sort((a, b) => (b.data || "").localeCompare(a.data || ""));
  const ym = new Date().toISOString().slice(0, 7);
  const doMes = ativos.filter((e) => e.data.startsWith(ym));
  const total = doMes.reduce((a, e) => a + e.valor, 0);
  const porCat = doMes.reduce<Record<string, number>>((acc, e) => {
    acc[e.categoria] = (acc[e.categoria] || 0) + e.valor;
    return acc;
  }, {});

  const accs = accounts.filter((a) => !a.deletedAt);
  const filteredAccountsForPayment = (forma: string) => accs.filter((a: any) => forma === "Crédito" ? String(a.tipo || "").toUpperCase().includes("CARTAO") || String(a.tipo || "").toUpperCase().includes("CRÉDITO") || String(a.tipo || "").toUpperCase().includes("CREDITO") : forma === "Débito" || forma === "Pix" ? !String(a.tipo || "").toUpperCase().includes("CARTAO") : true);
  const open = (e?: Expense) =>
    setEditing(e ? { ...e } : { ...empty, id: cuid() });

  const save = async () => {
    if (!editing) return;
    if (!editing.descricao.trim()) return alert("Informe a descrição");
    if (["Crédito", "Débito", "Pix"].includes(editing.formaPagamento) && !editing.accountId) return alert("Selecione o banco/cartão da forma de pagamento.");
    if (editing.parcelado && editing.qtdParcelas > 0) {
      const parcela = editing.valor / editing.qtdParcelas;
      if (!Number.isFinite(parcela) || parcela <= 0) return alert("Informe valor e quantidade de parcelas válidos.");
    }

    let cardPurchaseId = editing.cardPurchaseId;

    // Auto-vínculo: se é Crédito + parcelado + tem cartão escolhido, cria card_purchase
    if (
      editing.parcelado &&
      editing.formaPagamento === "Crédito" &&
      editing.accountId
    ) {
      const acc = accs.find((a) => a.id === editing.accountId);
      const debt = debts.find(
        (d) => !d.deletedAt && d.credor === acc?.nome && d.tipo === "Cartão",
      );
      if (debt) {
        const valorParcela =
          editing.qtdParcelas > 0
            ? editing.valor / editing.qtdParcelas
            : editing.valor;
        const cpId = cuid();
        await api.createCardPurchase({
          id: cpId,
          debtId: debt.id,
          descricao: editing.descricao,
          estabelecimento: "",
          dataCompra: editing.data,
          valorTotal: editing.valor,
          qtdParcelas: editing.qtdParcelas || 1,
          parcelasPagas: 0,
          valorParcela,
          primeiraParcela: editing.data.slice(0, 7),
          observacao: "Gerado a partir de gasto diário",
        });
        cardPurchaseId = cpId;
      }
    }

    const toSave = { ...editing, cardPurchaseId };
    if (expenses.find((x) => x.id === editing.id && !x.deletedAt)) {
      await api.updateExpense(editing.id, toSave);
    } else {
      await api.createExpense(toSave);
    }
    await loadAll();
    setEditing(null);
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await api.deleteExpense(deleteTarget.id);
    setDeleteTarget(null);
    await loadAll();
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Gastos diários</h1>
        <Button onClick={() => open()}>+ Novo</Button>
      </div>

      <Card>
        <div className="text-xs text-muted">Total deste mês</div>
        <div className="text-2xl font-bold">{fmtBRL(total)}</div>
        {Object.entries(porCat).length > 0 && (
          <div className="mt-2">
            {Object.entries(porCat)
              .sort(([, a]: any, [, b]: any) => b - a)
              .map(([cat, val]) => (
                <div key={cat} className="flex justify-between text-sm py-1">
                  <span>{cat}</span>
                  <span className="text-muted">{fmtBRL(val as number)}</span>
                </div>
              ))}
          </div>
        )}
      </Card>

      {ativos.map((e) => {
        const acc = accs.find((a) => a.id === e.accountId);
        return (
          <Card key={e.id}>
            <div className="flex justify-between">
              <div>
                <div className="font-bold">{e.descricao}</div>
                <div className="text-xs text-muted">
                  {e.data} · {e.categoria} · {e.formaPagamento}
                  {acc ? ` · ${acc.nome}` : ""}
                  {e.parcelado ? ` · ${e.qtdParcelas}x` : ""}
                </div>
              </div>
              <div className="text-danger font-bold">-{fmtBRL(e.valor)}</div>
            </div>
            <div className="flex gap-2 mt-2">
              <Button variant="ghost" onClick={() => open(e)}>
                Editar
              </Button>
              <Button variant="danger" onClick={() => setDeleteTarget(e)}>
                Excluir
              </Button>
            </div>
          </Card>
        );
      })}

      <ConfirmModal
        open={!!deleteTarget}
        title="Excluir gasto"
        message={deleteTarget ? `Excluir "${deleteTarget.descricao}"?` : ""}
        confirmLabel="Excluir"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />

      {editing && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-20"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-card rounded-lg p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(ev) => ev.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-4">
              {expenses.find((x) => x.id === editing.id)
                ? "Editar gasto"
                : "Novo gasto"}
            </h2>
            <Field
              label="Descrição"
              value={editing.descricao}
              onChange={(v: string) => setEditing({ ...editing, descricao: v })}
            />
            <Field
              label="Data"
              type="date"
              value={editing.data}
              onChange={(v: string) => setEditing({ ...editing, data: v })}
            />
            <Field
              label="Valor (R$)"
              type="number"
              value={editing.valor}
              onChange={(v: string) =>
                setEditing({ ...editing, valor: parseFloat(v) || 0 })
              }
            />
            <label className="block mb-3">
              <div className="text-xs text-muted mb-1">Categoria</div>
              <select
                className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                value={editing.categoria}
                onChange={(e) =>
                  setEditing({ ...editing, categoria: e.target.value })
                }
              >
                {CATS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block mb-3">
              <div className="text-xs text-muted mb-1">Forma de pagamento</div>
              <select
                className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                value={editing.formaPagamento}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    formaPagamento: e.target.value as PaymentMethod,
                  })
                }
              >
                {FORMAS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            {["Crédito", "Débito", "Pix"].includes(editing.formaPagamento) &&
              accs.length > 0 && (
                <label className="block mb-3">
                  <div className="text-xs text-muted mb-1">Banco / cartão</div>
                  <select
                    className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                    value={editing.accountId || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        accountId: e.target.value || null,
                      })
                    }
                  >
                    <option value="">—</option>
                    {filteredAccountsForPayment(editing.formaPagamento).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            {editing.formaPagamento === "Crédito" && (
              <>
                <label className="flex items-center gap-2 mb-3 text-sm">
                  <input
                    type="checkbox"
                    checked={editing.parcelado}
                    onChange={(e) =>
                      setEditing({ ...editing, parcelado: e.target.checked })
                    }
                  />
                  Compra parcelada
                </label>
                {editing.parcelado && (
                  <Field
                    label="Quantidade de parcelas"
                    type="number"
                    value={editing.qtdParcelas}
                    onChange={(v: string) =>
                      setEditing({ ...editing, qtdParcelas: parseInt(v) || 1 })
                    }
                  />
                )}
                {editing.parcelado && (
                  <p className="text-xs text-muted mb-3">
                    Será criada uma compra parcelada no cartão selecionado.
                  </p>
                )}
              </>
            )}
            <div className="flex gap-2 justify-end mt-4">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button onClick={save}>Salvar</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
