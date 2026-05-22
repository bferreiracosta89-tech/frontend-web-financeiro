"use client";

import { useEffect, useState } from "react";
import {
  Card,
  Button,
  Field,
  SelectField,
  Modal,
  ConfirmModal,
} from "@/components/UI";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { cuid, fmtBRL, todayISO } from "@/lib/format";
import type { Agreement, Debt } from "@/lib/types";

const empty: Agreement = {
  id: "",
  debtId: "",
  debtCredor: "",
  tipo: "EXTRAJUDICIAL",
  status: "SIMULACAO",
  dataAcordo: todayISO(),
  valorOriginal: 0,
  valorAcordado: 0,
  desconto: 0,
  novaParcela: 0,
  qtdParcelas: 0,
  parcelasPagas: 0,
  primeiroVencimento: "",
  canal: "",
  homologado: false,
  substituiDivida: true,
  observacao: "",
};

function num(v: any) {
  return Number(v || 0);
}
function validarParcelas(total: number, parcela: number, qtd: number) {
  if (total > 0 && parcela > 0 && qtd > 0) {
    const calc = parcela * qtd;
    if (Math.abs(calc - total) > Math.max(0.05, total * 0.01)) {
      return `Valor da parcela x quantidade precisa fechar o total. Total: R$ ${total.toFixed(2)}; cálculo: R$ ${calc.toFixed(2)}.`;
    }
  }
  return "";
}

function activeDebtsList(debts: Debt[]) {
  return debts.filter(
    (d) =>
      !d.deletedAt &&
      !["QUITADO", "CANCELADO"].includes(String(d.status || "").toUpperCase()),
  );
}

export default function AcordosPage() {
  const { debts, loadAll } = useStore();
  const [items, setItems] = useState<Agreement[]>([]);
  const [form, setForm] = useState<Agreement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Agreement | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const activeDebts = activeDebtsList(debts);

  async function load() {
    const data = await api.listAgreements().catch(() => []);
    setItems(
      data
        .filter((x: Agreement) => !x.deletedAt)
        .map((x: any) => ({
          ...x,
          debtCredor: x.debtCredor || x.credor || "",
        })),
    );
    await loadAll();
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  function open(a?: Agreement) {
    setForm(a ? { ...empty, ...a } : { ...empty, id: cuid() });
  }

  function selectDebt(id: string) {
    const d = activeDebts.find((x) => String(x.id) === String(id));
    setForm((f) => ({
      ...(f || { ...empty, id: cuid() }),
      debtId: id || "",
      debtCredor: d?.credor || "",
      valorOriginal: num(d?.total),
      valorAcordado: num(d?.total),
      novaParcela: num(d?.parcela),
      qtdParcelas: num(d?.qtdParcelas),
      parcelasPagas: 0,
    }));
  }


  async function save() {
    if (!form) return;
    if (!form.debtId) {
      setMessage(
        "Selecione uma dívida cadastrada. O acordo precisa estar vinculado para atualizar painel e dívida.",
      );
      return;
    }
    if (num(form.valorAcordado) <= 0 || num(form.novaParcela) <= 0) {
      setMessage("Informe valor acordado e nova parcela.");
      return;
    }
    const erroParcelas = validarParcelas(num(form.valorAcordado), num(form.novaParcela), num(form.qtdParcelas));
    if (erroParcelas) { setMessage(erroParcelas); return; }

    const localPayload: Agreement = {
      ...form,
      id: form.id || cuid(),
      debtId: form.debtId,
      debtCredor: form.debtCredor,
      valorOriginal: num(form.valorOriginal),
      valorAcordado: num(form.valorAcordado),
      desconto: num(form.desconto),
      novaParcela: num(form.novaParcela),
      qtdParcelas: num(form.qtdParcelas),
      parcelasPagas: num(form.parcelasPagas),
      homologado: !!form.homologado,
      substituiDivida: !!form.substituiDivida,
    };

    // Payload limpo para o backend. Não envie o objeto inteiro do state,
    // porque o Prisma de agreements não aceita debtId/debtCredor/userId/datas técnicas.
    const apiPayload = {
      debtId: localPayload.debtId || null,
      tipo: localPayload.tipo || "EXTRAJUDICIAL",
      status: localPayload.status || "SIMULACAO",
      dataAcordo: localPayload.dataAcordo || todayISO(),
      valorOriginal: num(localPayload.valorOriginal),
      valorAcordado: num(localPayload.valorAcordado),
      desconto: num(localPayload.desconto),
      novaParcela: num(localPayload.novaParcela),
      qtdParcelas: num(localPayload.qtdParcelas),
      parcelasPagas: num(form.parcelasPagas),
      primeiroVencimento: localPayload.primeiroVencimento || "",
      canal: localPayload.canal || "",
      homologado: !!localPayload.homologado,
      substituiDivida: !!localPayload.substituiDivida,
      observacao: localPayload.observacao || "",
      credor: localPayload.debtCredor || "",
      data: localPayload.dataAcordo || todayISO(),
      prazo: localPayload.qtdParcelas ? String(localPayload.qtdParcelas) : "",
    };

    const exists = items.some((x) => String(x.id) === String(localPayload.id));
    if (exists) await api.updateAgreement(localPayload.id, apiPayload);
    else await api.createAgreement({ id: localPayload.id, ...apiPayload });

    await loadAll();
    setForm(null);
    await load();
  }

  async function remove() {
    if (!deleteTarget) return;
    await api.deleteAgreement(deleteTarget.id);


    setDeleteTarget(null);
    await load();
  }

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-black">Acordos</h1>
          <p className="text-sm text-muted">
            Acordos vinculados a dívidas cadastradas.
          </p>
        </div>
        <Button onClick={() => open()}>+ Novo acordo</Button>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <Card>
            <p className="text-sm text-muted">Nenhum acordo cadastrado.</p>
          </Card>
        )}

        {items.map((a) => (
          <Card key={a.id}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="font-black">
                  {a.debtCredor || "Credor não informado"}
                </div>
                <div className="text-xs text-muted">
                  {a.dataAcordo} · {a.status || "SIMULAÇÃO"}
                </div>
                <div className="text-sm mt-1">
                  Original {fmtBRL(num(a.valorOriginal))} → Acordado{" "}
                  {fmtBRL(num(a.valorAcordado))} · Parcela{" "}
                  {fmtBRL(num(a.novaParcela))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" onClick={() => open(a)}>
                  Editar
                </Button>
                <Button variant="danger" onClick={() => setDeleteTarget(a)}>
                  Excluir
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {form && (
        <Modal
          title={
            items.some((x) => x.id === form.id)
              ? "Editar acordo"
              : "Novo acordo"
          }
          onClose={() => setForm(null)}
          footer={
            <>
              <Button variant="muted" onClick={() => setForm(null)}>
                Cancelar
              </Button>
              <Button onClick={save}>Salvar</Button>
            </>
          }
        >
          <SelectField
            label="Dívida vinculada"
            value={form.debtId || ""}
            onChange={selectDebt}
          >
            <option value="">Selecione uma dívida</option>
            {activeDebts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.credor} · {fmtBRL(num(d.total))} · Parcela{" "}
                {fmtBRL(num(d.parcela))}
              </option>
            ))}
          </SelectField>

          <Field
            label="Credor"
            value={form.debtCredor || ""}
            onChange={(v) => setForm({ ...form, debtCredor: v })}
          />

          <div className="grid md:grid-cols-2 gap-3">
            <Field
              label="Data do acordo"
              type="date"
              value={form.dataAcordo || ""}
              onChange={(v) => setForm({ ...form, dataAcordo: v })}
            />
            <Field
              label="Canal"
              value={form.canal || ""}
              onChange={(v) => setForm({ ...form, canal: v })}
            />
            <Field
              label="Valor original"
              type="number"
              value={form.valorOriginal}
              onChange={(v) =>
                setForm({ ...form, valorOriginal: parseFloat(v) || 0 })
              }
            />
            <Field
              label="Valor acordado"
              type="number"
              value={form.valorAcordado}
              onChange={(v) =>
                setForm({ ...form, valorAcordado: parseFloat(v) || 0 })
              }
            />
            <Field
              label="Nova parcela"
              type="number"
              value={form.novaParcela}
              onChange={(v) =>
                setForm({ ...form, novaParcela: parseFloat(v) || 0 })
              }
            />
            <Field
              label="Qtd. parcelas"
              type="number"
              value={form.qtdParcelas}
              onChange={(v) =>
                setForm({ ...form, qtdParcelas: parseInt(v) || 0 })
              }
            />
            <Field
              label="Primeiro vencimento"
              type="date"
              value={form.primeiroVencimento || ""}
              onChange={(v) => setForm({ ...form, primeiroVencimento: v })}
            />
            <Field
              label="Status"
              value={form.status || ""}
              onChange={(v) => setForm({ ...form, status: v })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm mb-3">
            <input
              type="checkbox"
              checked={!!form.homologado}
              onChange={(e) =>
                setForm({ ...form, homologado: e.target.checked })
              }
            />
            Homologado
          </label>
          <label className="flex items-center gap-2 text-sm mb-3">
            <input
              type="checkbox"
              checked={!!form.substituiDivida}
              onChange={(e) =>
                setForm({ ...form, substituiDivida: e.target.checked })
              }
            />
            Substitui a dívida original e zera parcelas pagas
          </label>
          <Field
            label="Observação"
            multiline
            value={form.observacao || ""}
            onChange={(v) => setForm({ ...form, observacao: v })}
          />
        </Modal>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Excluir acordo"
        message="Excluir o acordo retorna a dívida vinculada para PAGAR. Deseja continuar?"
        confirmLabel="Excluir"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />

      <ConfirmModal
        open={!!message}
        title="Atenção"
        message={message || ""}
        confirmLabel="OK"
        onCancel={() => setMessage(null)}
        onConfirm={() => setMessage(null)}
      />
    </>
  );
}
