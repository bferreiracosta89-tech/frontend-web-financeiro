'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, Button, Field, Section, ConfirmModal, Modal } from '@/components/UI';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { cuid, fmtBRL } from '@/lib/format';
import type { TaxReport } from '@/lib/types';

function num(v: any) {
  return Number(v || 0);
}

export default function IrpfPage() {
  const { income, debts, payments, loadAll } = useStore();
  const [items, setItems] = useState<TaxReport[]>([]);
  const [report, setReport] = useState<TaxReport | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaxReport | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const ano = new Date().getFullYear();

  async function load() {
    const data = await api.listTaxReports().catch(() => []);
    setItems((data || []).filter((x: any) => !(x.deletedAt || x.deleted_at)));
    // A listagem do IRPF não pode depender do loadAll; se outro endpoint falhar,
    // o relatório salvo deve continuar aparecendo na página.
    await loadAll().catch(() => undefined);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  const draft = useMemo<TaxReport>(() => {
    const dividas = debts
      .filter((d) => !d.deletedAt && String(d.status).toUpperCase() !== 'QUITADO')
      .reduce((a, d) => a + num(d.total), 0);

    const pagos = payments
      .filter((p: any) => String(p.competencia || '').startsWith(String(ano)) && p.tipo !== 'NAO_PAGO' && !p.deletedAt)
      .reduce((a, p: any) => a + num(p.valorPago), 0);

    const juros = payments
      .filter((p: any) => !p.deletedAt)
      .reduce((a, p: any) => a + num(p.juros), 0);

    const descontos = payments
      .filter((p: any) => !p.deletedAt)
      .reduce((a, p: any) => a + num(p.desconto), 0);

    return {
      id: cuid(),
      ano,
      rendimentos: num(income?.liquido) * 12,
      dividasDeclaraveis: dividas,
      pagamentosEfetuados: pagos,
      jurosPagos: juros,
      descontosObtidos: descontos,
      bancos: debts.map((d) => d.credor).filter(Boolean).join(', '),
      observacao: '',
    };
  }, [income, debts, payments, ano]);

  function gerar() {
    setReport(draft);
  }

  async function salvar() {
    if (!report) return;

    const payload: TaxReport = {
      ...report,
      id: report.id || cuid(),
      ano: Number(report.ano || ano),
      rendimentos: num(report.rendimentos),
      dividasDeclaraveis: num(report.dividasDeclaraveis),
      pagamentosEfetuados: num(report.pagamentosEfetuados),
      jurosPagos: num(report.jurosPagos),
      descontosObtidos: num(report.descontosObtidos),
      bancos: report.bancos || '',
      observacao: report.observacao || '',
    };

    const sameYear = items.find((x) => Number(x.ano) === Number(payload.ano));
    const exists = items.some((x) => String(x.id) === String(payload.id));
    const saved = exists
      ? await api.updateTaxReport(payload.id, payload)
      : sameYear
        ? await api.updateTaxReport(sameYear.id, { ...payload, id: sameYear.id })
        : await api.createTaxReport(payload);

    setItems((old) => [saved, ...old.filter((x) => String(x.id) !== String(saved.id) && Number(x.ano) !== Number(saved.ano))].sort((a, b) => Number(b.ano) - Number(a.ano)));
    setMessage('Relatório IRPF salvo e listado abaixo.');
    setReport(null);
    await load();
  }

  async function remove() {
    if (!deleteTarget) return;
    await api.deleteTaxReport(deleteTarget.id);
    setDeleteTarget(null);
    await load();
  }

  function pdf(r: TaxReport) {
    const html = `<html><head><title>IRPF ${r.ano}</title></head><body style="font-family:Arial;padding:32px"><h1>Relatório IRPF - Controle de Restauração Financeira</h1><p><b>Ano-base:</b> ${r.ano}</p><table border="1" cellspacing="0" cellpadding="8"><tr><td>Rendimentos estimados</td><td>${fmtBRL(num(r.rendimentos))}</td></tr><tr><td>Dívidas declaráveis</td><td>${fmtBRL(num(r.dividasDeclaraveis))}</td></tr><tr><td>Pagamentos efetuados</td><td>${fmtBRL(num(r.pagamentosEfetuados))}</td></tr><tr><td>Juros pagos</td><td>${fmtBRL(num(r.jurosPagos))}</td></tr><tr><td>Descontos obtidos</td><td>${fmtBRL(num(r.descontosObtidos))}</td></tr></table><h2>Bancos/Credores</h2><p>${r.bancos || ''}</p><h2>Observação</h2><p>${r.observacao || ''}</p></body></html>`;
    const w = window.open('', '_blank');
    if (w) {
      w.document.write(html);
      w.document.close();
      w.print();
    }
  }

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-black">IRPF</h1>
          <p className="text-sm text-muted">Relatório fiscal de dívidas, pagamentos, juros e descontos.</p>
        </div>
        <Button onClick={gerar}>Gerar prévia</Button>
      </div>

      {report && (
        <Card>
          <Section title="Prévia">
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Ano-base" type="number" value={report.ano} onChange={(v) => setReport({ ...report, ano: parseInt(v) || ano })} />
              <Field label="Rendimentos estimados" type="number" value={report.rendimentos} onChange={(v) => setReport({ ...report, rendimentos: parseFloat(v) || 0 })} />
              <Field label="Dívidas declaráveis" type="number" value={report.dividasDeclaraveis} onChange={(v) => setReport({ ...report, dividasDeclaraveis: parseFloat(v) || 0 })} />
              <Field label="Pagamentos efetuados" type="number" value={report.pagamentosEfetuados} onChange={(v) => setReport({ ...report, pagamentosEfetuados: parseFloat(v) || 0 })} />
              <Field label="Juros pagos" type="number" value={report.jurosPagos} onChange={(v) => setReport({ ...report, jurosPagos: parseFloat(v) || 0 })} />
              <Field label="Descontos obtidos" type="number" value={report.descontosObtidos} onChange={(v) => setReport({ ...report, descontosObtidos: parseFloat(v) || 0 })} />
            </div>
            <Field label="Bancos/Credores" multiline value={report.bancos || ''} onChange={(v) => setReport({ ...report, bancos: v })} />
            <Field label="Observação" multiline value={report.observacao || ''} onChange={(v) => setReport({ ...report, observacao: v })} />
            <div className="flex flex-wrap gap-2 mt-3">
              <Button onClick={salvar}>Salvar IRPF</Button>
              <Button variant="secondary" onClick={() => pdf(report)}>Exportar PDF</Button>
              <Button variant="muted" onClick={() => setReport(null)}>Cancelar</Button>
            </div>
          </Section>
        </Card>
      )}

      <div className="space-y-3">
        {items.length === 0 && <Card><p className="text-sm text-muted">Nenhum relatório salvo.</p></Card>}
        {items.map((r) => (
          <Card key={r.id}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="font-black">Ano-base {r.ano}</div>
                <div className="text-sm text-muted">
                  Pagamentos {fmtBRL(num((r as any).pagamentosEfetuados ?? (r as any).pagamentos_efetuados))} · Dívidas {fmtBRL(num((r as any).dividasDeclaraveis ?? (r as any).dividas_declaraveis))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" onClick={() => setReport({ ...r })}>Editar</Button>
                <Button variant="secondary" onClick={() => pdf(r)}>PDF</Button>
                <Button variant="danger" onClick={() => setDeleteTarget(r)}>Excluir</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <ConfirmModal open={!!deleteTarget} title="Excluir IRPF" message="Deseja excluir este relatório IRPF?" confirmLabel="Excluir" danger onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
      {message && (
        <Modal title="IRPF" onClose={() => setMessage(null)} footer={<Button onClick={() => setMessage(null)}>OK</Button>}>
          <p className="text-sm text-muted">{message}</p>
        </Modal>
      )}
    </>
  );
}
