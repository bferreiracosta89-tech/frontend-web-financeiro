"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, Button, Field, Modal, ConfirmModal } from "@/components/UI";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { cuid, fmtBRL, todayISO } from "@/lib/format";
import type { Debt, LegalAgreement } from "@/lib/types";

type LegalForm = LegalAgreement & {
  debtIds?: string;
  debt_ids?: string;
  numero_processo?: string;
  data_audiencia?: string;
  data_homologacao?: string;
  valor_consolidado?: number;
  parcela_judicial?: number;
  qtd_parcelas?: number;
  parcelas_pagas?: number;
  primeiro_vencimento?: string;
  credores_incluidos?: string;
  substitui_dividas?: boolean;
};

type DebtAny = Debt & {
  deleted_at?: string | null;
  statusAnterior?: string | null;
  status_anterior?: string | null;
  qtdParcelas?: number;
  parcelasPagas?: number;
};

const empty: LegalForm = {
  id: "",
  debtId: "",
  debtIds: "[]",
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
function validarParcelas(total: number, parcela: number, qtd: number) {
  if (total > 0 && parcela > 0 && qtd > 0) {
    const calc = parcela * qtd;
    if (Math.abs(calc - total) > Math.max(0.05, total * 0.01)) {
      return `Valor da parcela judicial x quantidade precisa fechar o total. Total: R$ ${total.toFixed(2)}; cálculo: R$ ${calc.toFixed(2)}.`;
    }
  }
  return "";
}

function uniq(ids: string[]) {
  return Array.from(new Set(ids.map(String).filter(Boolean)));
}

function parseDebtIds(value: any): string[] {
  if (!value) return [];

  if (Array.isArray(value)) return uniq(value);

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return uniq(parsed);
    } catch {
      return uniq(
        value
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      );
    }
  }

  return [];
}

function normalizeLegalAgreement(x: any): LegalForm {
  const debtIds =
    x.debtIds ||
    x.debt_ids ||
    (x.debtId || x.debt_id ? JSON.stringify([x.debtId || x.debt_id]) : "[]");

  return {
    ...x,
    id: x.id || "",
    debtId: x.debtId || x.debt_id || "",
    debtIds,
    numeroProcesso: x.numeroProcesso || x.numero_processo || x.processo || "",
    orgao: x.orgao || "Defensoria Pública",
    vara: x.vara || "",
    dataAudiencia: x.dataAudiencia || x.data_audiencia || "",
    dataHomologacao: x.dataHomologacao || x.data_homologacao || "",
    status: x.status || "EM_ANDAMENTO",
    valorConsolidado: num(
      x.valorConsolidado ?? x.valor_consolidado ?? x.valorTotal,
    ),
    parcelaJudicial: num(x.parcelaJudicial ?? x.parcela_judicial ?? x.parcela),
    qtdParcelas: num(x.qtdParcelas ?? x.qtd_parcelas ?? x.prazo),
    parcelasPagas: num(x.parcelasPagas ?? x.parcelas_pagas),
    primeiroVencimento: x.primeiroVencimento || x.primeiro_vencimento || "",
    credoresIncluidos: x.credoresIncluidos || x.credores_incluidos || "",
    substituiDividas: Boolean(
      x.substituiDividas ?? x.substitui_dividas ?? true,
    ),
    observacao: x.observacao || "",
  };
}

function availableDebtsList(debts: DebtAny[]) {
  return (debts || []).filter((d: any) => {
    const status = String(d.status || "").toUpperCase();

    return (
      !d.deletedAt &&
      !d.deleted_at &&
      status !== "QUITADO" &&
      status !== "CANCELADO"
    );
  });
}

export default function JudicialPage() {
  const { debts, loadAll } = useStore();

  const [items, setItems] = useState<LegalForm[]>([]);
  const [form, setForm] = useState<LegalForm | null>(null);
  const [selectedDebtIds, setSelectedDebtIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<LegalForm | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const availableDebts = useMemo(
    () => availableDebtsList(debts as DebtAny[]),
    [debts],
  );

  async function load() {
    await loadAll();
    const data = await api.listLegalAgreements().catch(() => []);
    setItems(
      data
        .filter((x: any) => !x.deletedAt && !x.deleted_at)
        .map(normalizeLegalAgreement),
    );
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!form) return;

    const selected = availableDebts.filter((d: any) =>
      selectedDebtIds.includes(String(d.id)),
    );

    const total = selected.reduce((a: number, d: any) => a + num(d.total), 0);
    const parcelaAtual = selected.reduce(
      (a: number, d: any) => a + num(d.parcela),
      0,
    );
    const credores = selected.map((d: any) => d.credor).filter(Boolean);

    setForm((old) => {
      if (!old) return old;
      return {
        ...old,
        debtIds: JSON.stringify(selectedDebtIds),
        valorConsolidado: total,
        parcelaJudicial: old.parcelaJudicial || parcelaAtual,
        credoresIncluidos: credores.join(", "),
      };
    });
  }, [selectedDebtIds, availableDebts]);

  function open(item?: LegalForm) {
    const normalized = item
      ? normalizeLegalAgreement(item)
      : { ...empty, id: cuid(), dataHomologacao: todayISO() };

    setForm(normalized);
    setSelectedDebtIds(parseDebtIds(normalized.debtIds || normalized.debt_ids));
  }

  function toggleDebt(id: string, checked: boolean) {
    setSelectedDebtIds((old) => {
      if (checked) return old.includes(id) ? old : [...old, id];
      return old.filter((x) => x !== id);
    });
  }

  function buildPayload(localForm: LegalForm) {
    return {
      debtIds: JSON.stringify(uniq(selectedDebtIds)),

      numeroProcesso: localForm.numeroProcesso || "",
      orgao: localForm.orgao || "Defensoria Pública",
      vara: localForm.vara || "",

      dataAudiencia: localForm.dataAudiencia || "",
      dataHomologacao: localForm.dataHomologacao || "",

      status: localForm.status || "EM_ANDAMENTO",

      valorConsolidado: num(localForm.valorConsolidado),
      parcelaJudicial: num(localForm.parcelaJudicial),

      qtdParcelas: num(localForm.qtdParcelas),
      parcelasPagas: num(localForm.parcelasPagas),

      primeiroVencimento: localForm.primeiroVencimento || "",

      credoresIncluidos: localForm.credoresIncluidos || "",
      substituiDividas: Boolean(localForm.substituiDividas),
      observacao: localForm.observacao || "",

      // Compatibilidade com campos legados do model atual.
      processo: localForm.numeroProcesso || "",
      valorTotal: num(localForm.valorConsolidado),
      parcela: num(localForm.parcelaJudicial),
      prazo: localForm.qtdParcelas ? String(localForm.qtdParcelas) : "",
    };
  }

  async function save() {
    if (!form) return;

    const newIds = uniq(selectedDebtIds);

    if (!newIds.length) {
      setMessage(
        "Selecione pelo menos uma dívida vinculada ao acordo judicial.",
      );
      return;
    }
    const erroParcelas = validarParcelas(num(form.valorConsolidado), num(form.parcelaJudicial), num(form.qtdParcelas));
    if (erroParcelas) { setMessage(erroParcelas); return; }

    setSaving(true);

    try {
      const payload = buildPayload(form);
      const existing = items.find((x) => String(x.id) === String(form.id));
      const oldIds = existing
        ? parseDebtIds(existing.debtIds || existing.debt_ids)
        : [];

      if (existing) {
        await api.updateLegalAgreement(form.id, payload);
      } else {
        await api.createLegalAgreement({ id: form.id, ...payload });
      }


      await loadAll();
      setForm(null);
      setSelectedDebtIds([]);
      await load();
      setMessage("Acordo judicial salvo e dívidas vinculadas atualizadas.");
    } catch (e: any) {
      setMessage(e?.message || "Falha ao salvar acordo judicial.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;

    try {
      await api.deleteLegalAgreement(deleteTarget.id);

      setDeleteTarget(null);
      await loadAll();
      await load();
      setMessage("Acordo judicial excluído e dívidas restauradas.");
    } catch (e: any) {
      setMessage(e?.message || "Falha ao excluir acordo judicial.");
    }
  }

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-black">Acordos judiciais</h1>
          <p className="text-sm text-muted">
            Consolide uma ou mais dívidas em acordo judicial.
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

        {items.map((a) => {
          const linkedIds = parseDebtIds(a.debtIds || a.debt_ids);
          const linkedDebts = (debts as DebtAny[]).filter((d: any) =>
            linkedIds.includes(String(d.id)),
          );

          return (
            <Card key={a.id}>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div>
                  <div className="font-black">
                    Processo {a.numeroProcesso || "sem número"}
                  </div>

                  <div className="text-xs text-muted">
                    {a.orgao || "Defensoria Pública"} ·{" "}
                    {a.status || "EM_ANDAMENTO"}
                  </div>

                  <div className="text-sm mt-1">
                    Consolidado {fmtBRL(num(a.valorConsolidado))} · Parcela{" "}
                    {fmtBRL(num(a.parcelaJudicial))} · {num(a.qtdParcelas)}{" "}
                    parcelas
                  </div>

                  <div className="text-xs text-muted mt-1">
                    Dívidas vinculadas:{" "}
                    {linkedDebts.length
                      ? linkedDebts.map((d: any) => d.credor).join(", ")
                      : a.credoresIncluidos || "não informado"}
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
          );
        })}
      </div>

      {form && (
        <Modal
          title={
            items.some((x) => String(x.id) === String(form.id))
              ? "Editar acordo judicial"
              : "Novo acordo judicial"
          }
          onClose={() => {
            setForm(null);
            setSelectedDebtIds([]);
          }}
          footer={
            <>
              <Button
                variant="muted"
                onClick={() => {
                  setForm(null);
                  setSelectedDebtIds([]);
                }}
              >
                Cancelar
              </Button>

              <Button onClick={save} disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </>
          }
        >
          <div className="mb-4">
            <div className="text-sm font-black mb-2">Dívidas vinculadas</div>

            {availableDebts.length === 0 && (
              <div className="text-sm text-muted border rounded-lg p-3">
                Nenhuma dívida disponível para vincular.
              </div>
            )}

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {availableDebts.map((d: any) => {
                const checked = selectedDebtIds.includes(String(d.id));

                return (
                  <label
                    key={d.id}
                    className={[
                      "flex items-start gap-3 border rounded-lg p-3 cursor-pointer transition",
                      checked
                        ? "border-blue-500 bg-blue-50"
                        : "border-border hover:bg-bg",
                    ].join(" ")}
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={checked}
                      onChange={(e) =>
                        toggleDebt(String(d.id), e.target.checked)
                      }
                    />

                    <div className="flex-1">
                      <div className="font-bold">{d.credor}</div>
                      <div className="text-xs text-muted">
                        Saldo {fmtBRL(num(d.total))} · Parcela{" "}
                        {fmtBRL(num(d.parcela))} · Status {d.status || "PAGAR"}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <Field
              label="Número do processo"
              value={form.numeroProcesso || ""}
              onChange={(v) => setForm({ ...form, numeroProcesso: v })}
            />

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
              label="Data da audiência"
              type="date"
              value={form.dataAudiencia || ""}
              onChange={(v) => setForm({ ...form, dataAudiencia: v })}
            />

            <Field
              label="Data da homologação"
              type="date"
              value={form.dataHomologacao || ""}
              onChange={(v) => setForm({ ...form, dataHomologacao: v })}
            />

            <Field
              label="Status"
              value={form.status || ""}
              onChange={(v) => setForm({ ...form, status: v })}
            />

            <Field
              label="Valor consolidado"
              type="number"
              value={form.valorConsolidado || 0}
              onChange={(v) =>
                setForm({ ...form, valorConsolidado: parseFloat(v) || 0 })
              }
            />

            <Field
              label="Parcela judicial"
              type="number"
              value={form.parcelaJudicial || 0}
              onChange={(v) =>
                setForm({ ...form, parcelaJudicial: parseFloat(v) || 0 })
              }
            />

            <Field
              label="Qtd. parcelas"
              type="number"
              value={form.qtdParcelas || 0}
              onChange={(v) =>
                setForm({ ...form, qtdParcelas: parseInt(v, 10) || 0 })
              }
            />

            <Field
              label="Parcelas pagas"
              type="number"
              value={form.parcelasPagas || 0}
              onChange={(v) =>
                setForm({ ...form, parcelasPagas: parseInt(v, 10) || 0 })
              }
            />

            <Field
              label="Primeiro vencimento"
              type="date"
              value={form.primeiroVencimento || ""}
              onChange={(v) => setForm({ ...form, primeiroVencimento: v })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm mb-3 mt-3">
            <input
              type="checkbox"
              checked={!!form.substituiDividas}
              onChange={(e) =>
                setForm({ ...form, substituiDividas: e.target.checked })
              }
            />
            Substitui as dívidas selecionadas e zera parcelas pagas
          </label>

          <Field
            label="Credores incluídos"
            value={form.credoresIncluidos || ""}
            onChange={(v) => setForm({ ...form, credoresIncluidos: v })}
          />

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
        title="Excluir acordo judicial"
        message="Excluir o acordo judicial retorna as dívidas vinculadas para o status anterior. Deseja continuar?"
        confirmLabel="Excluir"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />

      <ConfirmModal
        open={!!message}
        title="Aviso"
        message={message || ""}
        confirmLabel="OK"
        onCancel={() => setMessage(null)}
        onConfirm={() => setMessage(null)}
      />
    </>
  );
}
