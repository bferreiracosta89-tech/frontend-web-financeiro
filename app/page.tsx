"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, Button, ProgressBar, Stat } from "@/components/UI";
import Onboarding from "@/components/Onboarding";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { fmtBRL } from "@/lib/format";

function num(v: any) {
  return Number(v || 0);
}

function currentCompetencia() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function normStatus(s: any) {
  return String(s || "")
    .toUpperCase()
    .trim();
}

export default function DashboardPage() {
  const {
    income,
    minExist,
    debts = [],
    payments = [],
    expenses = [],
    accounts = [],
    cardPurchases = [],
    loadAll,
  } = useStore() as any;
  const [legalAgreements, setLegalAgreements] = useState<any[]>([]);

  useEffect(() => {
    loadAll().catch(() => {});
    api.listLegalAgreements().then(setLegalAgreements).catch(() => setLegalAgreements([]));
  }, [loadAll]);

  const competencia = currentCompetencia();

  const data = useMemo(() => {
    const rendaLiquida = num(income?.liquido);
    const minimo =
      num(minExist?.alimentacao) +
      num(minExist?.transporte) +
      num(minExist?.agua) +
      num(minExist?.energia) +
      num(minExist?.internet) +
      num(minExist?.saude) +
      num(minExist?.outros);

    const reserva = num(minExist?.reserva);

    const activeDebts = debts.filter((d: any) => {
      const st = normStatus(d.status);
      return !d.deletedAt && !["QUITADO", "CANCELADO"].includes(st);
    });

    const negociadas = activeDebts.filter((d: any) =>
      ["NEGOCIAR", "NEGOCIADA", "ACORDADO"].includes(normStatus(d.status)),
    );

    const pausadas = activeDebts.filter(
      (d: any) => normStatus(d.status) === "PAUSADO",
    );
    const judicializadas = activeDebts.filter(
      (d: any) => normStatus(d.status) === "JUDICIAL",
    );

    const judicialAgreements = legalAgreements.filter((a: any) =>
      !a.deletedAt && !a.deleted_at && Boolean(a.substituiDividas ?? a.substitui_dividas ?? true),
    );

    // Dívida NEGOCIAR/NEGOCIADA/ACORDADO entra na obrigação mensal.
    // A negociação aceita já atualiza a própria dívida no backend/app; portanto,
    // o painel deve somar a parcela atual da dívida negociada, e não excluir NEGOCIAR.
    const nonJudicialDebts = activeDebts.filter((d: any) =>
      !["JUDICIAL", "PAUSADO"].includes(normStatus(d.status)),
    );
    const totalJudicial = judicialAgreements.reduce(
      (a: number, ag: any) => a + num(ag.parcelaJudicial ?? ag.parcela_judicial ?? ag.parcela),
      0,
    );

    const previstoMes =
      nonJudicialDebts.reduce((a: number, d: any) => a + num(d.parcela), 0) +
      totalJudicial;

    const monthPayments = payments.filter((p: any) => {
      const comp =
        p.competencia ||
        String(p.dataPagamento || p.data_pagamento || "").slice(0, 7);
      return comp === competencia && !p.deletedAt && !p.deleted_at;
    });

    const nonJudicialDebtIds = new Set(nonJudicialDebts.map((d: any) => String(d.id)));
    const panelPayments = monthPayments.filter((p: any) =>
      nonJudicialDebtIds.has(String(p.debtId ?? p.debt_id ?? '')),
    );

    const pagosReais = panelPayments.filter(
      (p: any) => String(p.tipo || "").toUpperCase() !== "NAO_PAGO",
    );
    const pagoMes = nonJudicialDebts.reduce((total: number, d: any) => {
      const pagoDaDivida = pagosReais
        .filter((p: any) => String(p.debtId ?? p.debt_id) === String(d.id))
        .reduce((a: number, p: any) => a + num(p.valorPago ?? p.valor_pago), 0);
      return total + Math.min(num(d.parcela), pagoDaDivida);
    }, 0);

    const paidIds = new Set(
      pagosReais.map((p: any) => String(p.debtId ?? p.debt_id)).filter(Boolean),
    );

    const naoPagoIds = new Set(
      panelPayments
        .filter((p: any) => String(p.tipo || "").toUpperCase() === "NAO_PAGO")
        .map((p: any) => String(p.debtId ?? p.debt_id))
        .filter((id: string) => id && !paidIds.has(id)),
    );

    const pendenteMesDividas = nonJudicialDebts.reduce((total: number, d: any) => {
      const id = String(d.id);
      const pagoDaDivida = pagosReais
        .filter((p: any) => String(p.debtId ?? p.debt_id) === id)
        .reduce((a: number, p: any) => a + num(p.valorPago ?? p.valor_pago), 0);
      return total + Math.max(0, num(d.parcela) - pagoDaDivida);
    }, 0);
    const pendenteMes = Math.max(0, pendenteMesDividas + totalJudicial);

    const gastosMes = expenses
      .filter((e: any) => {
        const date = String(e.data || e.createdAt || e.created_at || "");
        return (
          date.slice(0, 7) === competencia && !e.deletedAt && !e.deleted_at
        );
      })
      .reduce((a: number, e: any) => {
        const valor = num(e.valor);
        const parcelado = Boolean(e.parcelado);
        const qtd = Math.max(1, num(e.qtdParcelas ?? e.qtd_parcelas));
        return a + (parcelado ? valor / qtd : valor);
      }, 0);

    const saldoDevedor =
      nonJudicialDebts.reduce(
        (a: number, d: any) => a + num(d.total ?? d.valorTotal ?? d.valor_total),
        0,
      ) +
      judicialAgreements.reduce(
        (a: number, ag: any) => a + num(ag.valorConsolidado ?? ag.valor_consolidado ?? ag.valorTotal),
        0,
      );

    const activeAccounts = accounts.filter((c: any) => !c.deletedAt && !c.deleted_at);
    const limiteTotal = activeAccounts.reduce(
      (a: number, c: any) => a + num(c.limiteTotal ?? c.limite_total),
      0,
    );
    const limiteUsado = activeAccounts.reduce((total: number, c: any) => {
      const accountId = String(c.id);
      const tipoConta = String(c.tipo || '').toUpperCase();
      const manual = num(c.limiteUsado ?? c.limite_usado);
      const gastosConta = expenses
        .filter((e: any) => !e.deletedAt && !e.deleted_at)
        .filter((e: any) => String(e.accountId ?? e.account_id ?? '') === accountId)
        .filter((e: any) => {
          const forma = String(e.formaPagamento ?? e.forma_pagamento ?? '').toUpperCase();
          if (tipoConta.includes('CARTAO') || tipoConta.includes('CREDITO') || tipoConta.includes('CRÉDITO')) {
            return forma.includes('CRÉDITO') || forma.includes('CREDITO') || forma.includes('CARTAO');
          }
          return forma.includes('PIX') || forma.includes('DÉBITO') || forma.includes('DEBITO');
        })
        .reduce((a: number, e: any) => a + num(e.valor), 0);

      const comprasCartao = cardPurchases
        .filter((cp: any) => !cp.deletedAt && !cp.deleted_at)
        .filter((cp: any) => {
          if (String(cp.accountId ?? cp.account_id ?? '') === accountId) return true;
          const debt = debts.find((d: any) => String(d.id) === String(cp.debtId ?? cp.debt_id));
          return !!debt && String(debt.credor || '').trim() === String(c.nome || '').trim();
        })
        .reduce((a: number, cp: any) => {
          const valorParcela = num(cp.valorParcela ?? cp.valor_parcela);
          const qtd = num(cp.qtdParcelas ?? cp.qtd_parcelas);
          const pagas = num(cp.parcelasPagas ?? cp.parcelas_pagas);
          return a + (valorParcela > 0 ? valorParcela * Math.max(0, qtd - pagas) : num(cp.valorTotal ?? cp.valor_total));
        }, 0);
      return total + manual + gastosConta + comprasCartao;
    }, 0);
    const creditoDisponivel = Math.max(0, limiteTotal - limiteUsado);

    const capacidadeAntesDividas = rendaLiquida - minimo - reserva - gastosMes;
    const capacidadeReal = capacidadeAntesDividas - pendenteMes;
    const comprometimento =
      rendaLiquida > 0 ? (previstoMes / rendaLiquida) * 100 : 0;

    const parcelProgress = nonJudicialDebts
      .map((d: any) => {
        const previsto = num(d.parcela);
        const pago = pagosReais
          .filter((p: any) => String(p.debtId ?? p.debt_id) === String(d.id))
          .reduce((a: number, p: any) => a + num(p.valorPago ?? p.valor_pago), 0);
        return {
          id: d.id,
          credor: d.credor || "Sem credor",
          previsto,
          pago: Math.min(previsto, pago),
          restante: Math.max(0, previsto - pago),
        };
      })
      .filter((x: any) => x.previsto > 0)
      .sort((a: any, b: any) => b.restante - a.restante)
      .slice(0, 8);

    return {
      rendaLiquida,
      minimo,
      reserva,
      activeDebts,
      previstoMes,
      pagoMes,
      pendenteMes,
      gastosMes,
      saldoDevedor,
      capacidadeReal,
      comprometimento,
      creditoDisponivel,
      negociadas,
      pausadas,
      judicializadas,
      naoPagoCount: naoPagoIds.size,
      limiteTotal,
      limiteUsado,
      parcelProgress,
    };
  }, [income, minExist, debts, payments, expenses, accounts, cardPurchases, legalAgreements, competencia]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-black">Painel financeiro</h1>
          <p className="text-sm text-muted">
            Visão web espelhada do app: dívidas, pagamentos, gastos, acordos e
            capacidade.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => loadAll()}>
            Atualizar
          </Button>
          <Link href="/dividas">
            <Button>Nova dívida</Button>
          </Link>
        </div>
      </div>

      <Onboarding />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <Stat
            label="Previsto no mês"
            value={fmtBRL(data.previstoMes)}
            color="text-danger"
          />
        </Card>
        <Card>
          <Stat
            label="Pago no mês"
            value={fmtBRL(data.pagoMes)}
            color="text-success"
          />
        </Card>
        <Card>
          <Stat
            label="Pendente no mês"
            value={fmtBRL(data.pendenteMes)}
            color="text-warning"
          />
        </Card>
        <Card>
          <Stat
            label="Capacidade real"
            value={fmtBRL(Math.max(0, data.capacidadeReal))}
            color={data.capacidadeReal >= 0 ? "text-success" : "text-danger"}
          />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-black">Resumo do mês</h2>
              <p className="text-xs text-muted">Competência {competencia}</p>
            </div>
            <span
              className={`rounded px-3 py-1 text-xs font-bold ${data.capacidadeReal >= 0 ? "bg-successBg text-success" : "bg-dangerBg text-danger"}`}
            >
              {data.capacidadeReal >= 0 ? "Controlado" : "Atenção"}
            </span>
          </div>

          <div className="space-y-4">
            <ProgressBar
              label="Comprometimento da renda"
              value={Number(data.comprometimento.toFixed(0))}
              max={100}
              color={
                data.comprometimento >= 50
                  ? "bg-danger"
                  : data.comprometimento >= 35
                    ? "bg-warning"
                    : "bg-success"
              }
            />
            <ProgressBar
              label="Pagamentos do mês"
              value={data.pagoMes}
              max={Math.max(data.previstoMes, 1)}
              color="bg-success"
            />
            <ProgressBar
              label="Crédito usado"
              value={data.limiteUsado}
              max={Math.max(data.limiteTotal, 1)}
              color="bg-warning"
            />
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="rounded bg-bg p-3">
              <div className="text-xs text-muted">Gastos do mês</div>
              <div className="font-black">{fmtBRL(data.gastosMes)}</div>
            </div>
            <div className="rounded bg-bg p-3">
              <div className="text-xs text-muted">Saldo devedor</div>
              <div className="font-black">{fmtBRL(data.saldoDevedor)}</div>
            </div>
            <div className="rounded bg-bg p-3">
              <div className="text-xs text-muted">Crédito disponível</div>
              <div className="font-black">{fmtBRL(data.creditoDisponivel)}</div>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-black">Status das dívidas</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Ativas</span>
              <strong>{data.activeDebts.length}</strong>
            </div>
            <div className="flex justify-between">
              <span>Negociadas</span>
              <strong>{data.negociadas.length}</strong>
            </div>
            <div className="flex justify-between">
              <span>Judicializadas</span>
              <strong>{data.judicializadas.length}</strong>
            </div>
            <div className="flex justify-between">
              <span>Pausadas</span>
              <strong>{data.pausadas.length}</strong>
            </div>
            <div className="flex justify-between">
              <span>Marcadas não pagas</span>
              <strong>{data.naoPagoCount}</strong>
            </div>
          </div>
          <div className="mt-4 grid gap-2">
            <Link href="/negociacoes">
              <Button variant="ghost" className="w-full">
                Negociações
              </Button>
            </Link>
            <Link href="/juridico">
              <Button variant="ghost" className="w-full">
                Judicial
              </Button>
            </Link>
            <Link href="/mes-a-mes">
              <Button variant="ghost" className="w-full">
                Mês a Mês
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {data.parcelProgress?.length > 0 && (
        <Card>
          <h2 className="mb-3 font-black">Parcelas por credor</h2>
          <div className="space-y-3">
            {data.parcelProgress.map((item: any) => (
              <div key={item.id} className="border-b border-border pb-3 last:border-b-0">
                <div className="mb-1 flex items-center justify-between text-sm">
                  <strong>{item.credor}</strong>
                  <span className={item.restante > 0 ? "font-bold text-danger" : "font-bold text-success"}>
                    {fmtBRL(item.pago)} / {fmtBRL(item.previsto)}
                  </span>
                </div>
                <ProgressBar
                  label={`Restante: ${fmtBRL(item.restante)}`}
                  value={item.pago}
                  max={Math.max(item.previsto, 1)}
                  color={item.restante > 0 ? "bg-warning" : "bg-success"}
                />
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
