"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, Button, Field, Modal, ConfirmModal } from "@/components/UI";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { cuid, fmtBRL, todayISO } from "@/lib/format";
import type { Debt } from "@/lib/types";

type JudicialForm = {
  id: string;
  debtIds: string;
  numeroProcesso: string;
  processo?: string;
  orgao: string;
  vara: string;
  dataAudiencia: string;
  dataHomologacao: string;
  status: string;
  valorConsolidado: number;
  valorTotal?: number;
  parcelaJudicial: number;
  parcela?: number;
  qtdParcelas: number;
  parcelasPagas: number;
  primeiroVencimento: string;
  prazo?: string;
  credoresIncluidos: string;
  substituiDividas: boolean;
  observacao: string;
  deletedAt?: string | null;
};

const empty: JudicialForm = {
  id: "",
  debtIds: "",
  numeroProcesso: "",
  orgao: "Defensoria Pública",
  vara: "",
  dataAudiencia: "",
  dataHomologacao: todayISO(),
  status: "EM_ANDAMENTO",
  valorConsolidado: 0,
  parcelaJudicial: 0,
  qtdParcelas: 0,
  parcelasPagas: 0,
  primeiroVencimento: "",
  credoresIncluidos: "",
  substituiDividas: true,
  observacao: "",
};

function num(v: any) {
  return Number(v || 0);
}

function splitIds(value: any): string[] {
  return String(value || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function joinIds(ids: string[]) {
  return Array.from(new Set(ids.filter(Boolean))).join(",");
}

function normalizeJudicial(x: any): JudicialForm {
  const debtIds = x.debtIds || x.debt_ids || x.debtId || x.debt_id || "";
  return {
    ...empty,
    ...x,
    id: String(x.id || ""),
    debtIds: String(debtIds || ""),
    numeroProcesso: x.numeroProcesso || x.numero_processo || x.processo || "",
    processo: x.processo || x.numeroProcesso || x.numero_processo || "",
    orgao: x.orgao || "Defensoria Pública",
    vara: x.vara || "",
    dataAudiencia: x.dataAudiencia || x.data_audiencia || "",
    dataHomologacao: x.dataHomologacao || x.data_homologacao || "",
    valorConsolidado: num(
      x.valorConsolidado ??
        x.valor_consolidado ??
        x.valorTotal ??
        x.valor_total,
    ),
    valorTotal: num(
      x.valorTotal ??
        x.valor_total ??
        x.valorConsolidado ??
        x.valor_consolidado,
    ),
    parcelaJudicial: num(x.parcelaJudicial ?? x.parcela_judicial ?? x.parcela),
    parcela: num(x.parcela ?? x.parcelaJudicial ?? x.parcela_judicial),
    qtdParcelas: num(x.qtdParcelas ?? x.qtd_parcelas),
    parcelasPagas: num(x.parcelasPagas ?? x.parcelas_pagas),
    primeiroVencimento: x.primeiroVencimento || x.primeiro_vencimento || "",
    prazo: x.prazo || String(x.qtdParcelas ?? x.qtd_parcelas ?? ""),
    credoresIncluidos: x.credoresIncluidos || x.credores_incluidos || "",
    substituiDividas: !!(x.substituiDividas ?? x.substitui_dividas ?? true),
    observacao: x.observacao || "",
  };
}

function activeDebtsList(debts: Debt[]) {
  return debts.filter(
    (d) =>
      !d.deletedAt &&
      !["QUITADO", "CANCELADO"].includes(String(d.status || "").toUpperCase()),
  );
}

export default function JudicialPage() {
  const { debts, loadAll } = useStore();
  const [items, setItems] = useState<JudicialForm[]>([]);
  const [form, setForm] = useState<JudicialForm | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JudicialForm | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const activeDebts = useMemo(() => activeDebtsList(debts), [debts]);

  async function load() {
    await loadAll();
    const data = await (api as any).listLegalAgreements().catch(() => []);
    setItems(
      (data || []).filter((x: any) => !x.deletedAt).map(normalizeJudicial),
    );
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  function open(item?: JudicialForm) {
    setForm(item ? normalizeJudicial(item) : { ...empty, id: cuid() });
  }

  function toggleDebt(id: string) {
    setForm((current) => {
      const f = current || { ...empty, id: cuid() };
      const ids = splitIds(f.debtIds);
      const next = ids.includes(id)
        ? ids.filter((x) => x !== id)
        : [...ids, id];
      const selectedDebts = activeDebts.filter((d) =>
        next.includes(String(d.id)),
      );
      const valor = selectedDebts.reduce(
        (a, d) => a + num((d as any).total ?? (d as any).valorTotal),
        0,
      );
      const parcela = selectedDebts.reduce(
        (a, d) => a + num((d as any).parcela),
        0,
      );
      const credores = selectedDebts
        .map((d) => d.credor)
        .filter(Boolean)
        .join(", ");
      return {
        ...f,
        debtIds: joinIds(next),
        credoresIncluidos: credores,
        valorConsolidado: valor,
        valorTotal: valor,
        parcelaJudicial: parcela,
        parcela,
        parcelasPagas: 0,
      };
    });
  }

  function buildPayload(source: JudicialForm) {
    return {
      debtIds: source.debtIds || "",
      numeroProcesso: source.numeroProcesso || "",
      processo: source.numeroProcesso || "",
      orgao: source.orgao || "Defensoria Pública",
      vara: source.vara || "",
      dataAudiencia: source.dataAudiencia || "",
      dataHomologacao: source.dataHomologacao || "",
      status: source.status || "EM_ANDAMENTO",
      valorConsolidado: num(source.valorConsolidado),
      valorTotal: num(source.valorConsolidado),
      parcelaJudicial: num(source.parcelaJudicial),
      parcela: num(source.parcelaJudicial),
      qtdParcelas: num(source.qtdParcelas),
      parcelasPagas: 0,
      primeiroVencimento: source.primeiroVencimento || "",
      prazo: String(source.qtdParcelas || ""),
      credoresIncluidos: source.credoresIncluidos || "",
      substituiDividas: !!source.substituiDividas,
      observacao: source.observacao || "",
    };
  }

  async function save() {
    if (!form) return;
    const ids = splitIds(form.debtIds);
    if (!ids.length) {
      setMessage(
        "Selecione pelo menos uma dívida cadastrada para o acordo judicial.",
      );
      return;
    }
    if (num(form.valorConsolidado) <= 0 || num(form.parcelaJudicial) <= 0) {
      setMessage("Informe valor consolidado e parcela judicial.");
      return;
    }

    const payload = buildPayload(form);
    const exists = items.some((x) => String(x.id) === String(form.id));
    if (exists) await (api as any).updateLegalAgreement(form.id, payload);
    else
      await (api as any).createLegalAgreement({
        id: form.id || cuid(),
        ...payload,
      });

    setForm(null);
    await load();
  }

  async function remove() {
    if (!deleteTarget) return;
    await (api as any).deleteLegalAgreement(deleteTarget.id);
    setDeleteTarget(null);
    await load();
  }

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-black">Acordos judiciais</h1>
          <p className="text-sm text-muted">
            Agrupe uma ou mais dívidas em uma repactuação judicial.
          </p>
        </div>
        <Button onClick={() => open()}>+ Novo judicial</Button>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <Card>
            <p className="text-sm text-muted">
              Nenhum acordo judicial cadastrado.
            </p>
          </Card>
        )}
        {items.map((a) => (
          <Card key={a.id}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="font-black">
                  {a.numeroProcesso || "Processo sem número"}
                </div>
                <div className="text-xs text-muted">
                  {a.orgao || "Órgão não informado"} · {a.status}
                </div>
                <div className="text-sm mt-1">
                  Consolidado {fmtBRL(num(a.valorConsolidado))} · Parcela{" "}
                  {fmtBRL(num(a.parcelaJudicial))}
                </div>
                {a.credoresIncluidos && (
                  <div className="text-xs text-muted mt-1">
                    {a.credoresIncluidos}
                  </div>
                )}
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
              ? "Editar judicial"
              : "Novo judicial"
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
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wide font-black text-muted mb-2">
              Dívidas incluídas
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto border border-border rounded-lg p-2">
              {activeDebts.map((d) => {
                const checked = splitIds(form.debtIds).includes(String(d.id));
                return (
                  <label
                    key={d.id}
                    className={`flex items-start gap-3 rounded p-2 cursor-pointer ${checked ? "bg-infoBg" : "hover:bg-bg"}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDebt(String(d.id))}
                      className="mt-1"
                    />
                    <span className="flex-1">
                      <span className="block font-bold">{d.credor}</span>
                      <span className="block text-xs text-muted">
                        Saldo {fmtBRL(num(d.total))} · Parcela{" "}
                        {fmtBRL(num(d.parcela))}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <Field
            label="Número do processo"
            value={form.numeroProcesso || ""}
            onChange={(v) => setForm({ ...form, numeroProcesso: v })}
          />
          <div className="grid md:grid-cols-2 gap-3">
            <Field
              label="Órgão"
              value={form.orgao || ""}
              onChange={(v) => setForm({ ...form, orgao: v })}
            />
            <Field
              label="Vara"
              value={form.vara || ""}
              onChange={(v) => setForm({ ...form, vara: v })}
            />
            <Field
              label="Data audiência"
              type="date"
              value={form.dataAudiencia || ""}
              onChange={(v) => setForm({ ...form, dataAudiencia: v })}
            />
            <Field
              label="Data homologação"
              type="date"
              value={form.dataHomologacao || ""}
              onChange={(v) => setForm({ ...form, dataHomologacao: v })}
            />
            <Field
              label="Valor consolidado"
              type="number"
              value={form.valorConsolidado}
              onChange={(v) =>
                setForm({
                  ...form,
                  valorConsolidado: parseFloat(v) || 0,
                  valorTotal: parseFloat(v) || 0,
                })
              }
            />
            <Field
              label="Parcela judicial"
              type="number"
              value={form.parcelaJudicial}
              onChange={(v) =>
                setForm({
                  ...form,
                  parcelaJudicial: parseFloat(v) || 0,
                  parcela: parseFloat(v) || 0,
                })
              }
            />
            <Field
              label="Quantidade de parcelas"
              type="number"
              value={form.qtdParcelas}
              onChange={(v) =>
                setForm({
                  ...form,
                  qtdParcelas: parseInt(v, 10) || 0,
                  prazo: v,
                })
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
              checked={!!form.substituiDividas}
              onChange={(e) =>
                setForm({ ...form, substituiDividas: e.target.checked })
              }
            />
            Substitui as dívidas selecionadas nos cálculos e zera parcelas pagas
          </label>
          <Field
            label="Credores incluídos"
            value={form.credoresIncluidos || ""}
            onChange={(v) => setForm({ ...form, credoresIncluidos: v })}
          />
          <Field
            label="Observação"
            value={form.observacao || ""}
            onChange={(v) => setForm({ ...form, observacao: v })}
          />
        </Modal>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Excluir acordo judicial"
        message="Excluir o acordo retorna as dívidas vinculadas para PAGAR. Deseja continuar?"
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
