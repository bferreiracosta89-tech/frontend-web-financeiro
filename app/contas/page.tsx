"use client";
import { useState } from "react";
import {
  Card,
  Button,
  Field,
  ProgressBar,
  Stat,
  ConfirmModal,
} from "@/components/UI";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { fmtBRL, cuid } from "@/lib/format";
import type { Account, AccountKind } from "@/lib/types";

const empty: Account = {
  id: "",
  nome: "",
  tipo: "CARTAO_CREDITO",
  limiteTotal: 0,
  diaFechamento: 0,
  diaVencimento: 0,
  observacao: "",
};

export default function ContasPage() {
  const { accounts, debts, cardPurchases, expenses, loadAll } = useStore();
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);

  const ativos = accounts.filter((a) => !a.deletedAt);

  const detalhe = ativos.map((a) => {
    let usado = 0;
    const gastosDaConta = expenses.filter((e: any) => !e.deletedAt && String(e.accountId || '') === String(a.id || ''));
    usado += gastosDaConta.reduce((s: number, e: any) => s + Number(e.valor || 0), 0);
    if (a.tipo === "CARTAO_CREDITO") {
      const debt = debts.find(
        (d) => !d.deletedAt && d.credor === a.nome && d.tipo === "Cartão",
      );
      if (debt) {
        const compras = cardPurchases.filter(
          (c) => !c.deletedAt && c.debtId === debt.id,
        );
        usado += compras.reduce(
          (s, c) =>
            s + c.valorParcela * Math.max(0, c.qtdParcelas - c.parcelasPagas),
          0,
        );
      }
    }
    return { ...a, usado, disponivel: Math.max(0, a.limiteTotal - usado) };
  });
  const limiteGeral = detalhe.reduce((a, b) => a + b.limiteTotal, 0);
  const usadoGeral = detalhe.reduce((a, b) => a + b.usado, 0);
  const dispGeral = Math.max(0, limiteGeral - usadoGeral);

  const open = (a?: Account) =>
    setEditing(a ? { ...a } : { ...empty, id: cuid() });

  const save = async () => {
    if (!editing) return;
    if (!editing.nome.trim()) return alert("Informe o nome");
    if (accounts.find((x) => x.id === editing.id && !x.deletedAt)) {
      await api.updateAccount(editing.id, editing);
    } else {
      await api.createAccount(editing);
    }
    await loadAll();
    setEditing(null);
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await api.deleteAccount(deleteTarget.id);
    setDeleteTarget(null);
    await loadAll();
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Contas e Limites</h1>
        <Button onClick={() => open()}>+ Nova</Button>
      </div>

      <Card>
        <div className="font-bold mb-2">Crédito disponível</div>
        <div className="flex">
          <Stat
            label="Limite total"
            value={fmtBRL(limiteGeral)}
            color="text-info"
          />
          <Stat label="Usado" value={fmtBRL(usadoGeral)} color="text-danger" />
          <Stat
            label="Disponível"
            value={fmtBRL(dispGeral)}
            color="text-success"
          />
        </div>
      </Card>

      {detalhe.map((a) => (
        <Card key={a.id}>
          <div className="flex justify-between items-center">
            <div>
              <div className="font-bold">{a.nome}</div>
              <div className="text-xs text-muted">
                {a.tipo === "CARTAO_CREDITO"
                  ? "Cartão de crédito"
                  : "Conta corrente / cheque especial"}
              </div>
            </div>
            <div className="font-bold">{fmtBRL(a.disponivel)}</div>
          </div>
          <div className="mt-2">
            <ProgressBar
              value={a.usado}
              max={a.limiteTotal || 1}
              color={
                a.limiteTotal > 0 && a.usado / a.limiteTotal > 0.8
                  ? "bg-danger"
                  : a.limiteTotal > 0 && a.usado / a.limiteTotal > 0.5
                    ? "bg-warning"
                    : "bg-success"
              }
              label={`Usado ${fmtBRL(a.usado)} de ${fmtBRL(a.limiteTotal)}`}
            />
          </div>
          <div className="flex gap-2 mt-2">
            <Button variant="ghost" onClick={() => open(a)}>
              Editar
            </Button>
            <Button variant="danger" onClick={() => setDeleteTarget(a)}>
              Excluir
            </Button>
          </div>
        </Card>
      ))}

      <ConfirmModal
        open={!!deleteTarget}
        title="Excluir conta"
        message={deleteTarget ? `Excluir "${deleteTarget.nome}"?` : ""}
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
            className="bg-card rounded-lg p-6 max-w-xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-4">
              {accounts.find((x) => x.id === editing.id)
                ? "Editar conta"
                : "Nova conta"}
            </h2>
            <Field
              label="Nome do banco/cartão"
              value={editing.nome}
              onChange={(v: string) => setEditing({ ...editing, nome: v })}
            />
            <label className="block mb-3">
              <div className="text-xs text-muted mb-1">Tipo</div>
              <select
                className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                value={editing.tipo}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    tipo: e.target.value as AccountKind,
                  })
                }
              >
                <option value="CARTAO_CREDITO">Cartão de crédito</option>
                <option value="CONTA_CORRENTE">Conta corrente</option>
              </select>
            </label>
            <Field
              label={
                editing.tipo === "CARTAO_CREDITO"
                  ? "Limite do cartão (R$)"
                  : "Limite cheque especial (R$)"
              }
              type="number"
              value={editing.limiteTotal}
              onChange={(v: string) =>
                setEditing({ ...editing, limiteTotal: parseFloat(v) || 0 })
              }
            />
            {editing.tipo === "CARTAO_CREDITO" && (
              <div className="flex gap-2">
                <Field
                  label="Dia de fechamento"
                  type="number"
                  value={editing.diaFechamento}
                  onChange={(v: string) =>
                    setEditing({ ...editing, diaFechamento: parseInt(v) || 0 })
                  }
                />
                <Field
                  label="Dia de vencimento"
                  type="number"
                  value={editing.diaVencimento}
                  onChange={(v: string) =>
                    setEditing({ ...editing, diaVencimento: parseInt(v) || 0 })
                  }
                />
              </div>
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
