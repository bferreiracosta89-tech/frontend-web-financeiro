'use client';

import { useState } from 'react';
import { Card, Button, Field, SelectField, Modal, ConfirmModal } from '@/components/UI';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { fmtBRL, cuid, todayISO } from '@/lib/format';
import type { Debt, Negotiation } from '@/lib/types';

const CHANNELS = ['Telefone', 'WhatsApp', 'App', 'Agência', 'E-mail'];

const empty: Negotiation = {
  id: '',
  debtId: '',
  credor: '',
  data: todayISO(),
  canal: 'Telefone',
  resposta: '',
  proposta: '',
  novaParcela: 0,
  prazo: '',
  aceito: false,
  proximaAcao: '',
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
  return debts.filter((d) => !d.deletedAt && !['QUITADO', 'CANCELADO'].includes(String(d.status || '').toUpperCase()));
}

export default function NegociacoesPage() {
  const { negotiations, debts, loadAll } = useStore();
  const [editing, setEditing] = useState<Negotiation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Negotiation | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const activeDebts = activeDebtsList(debts);
  const ativos = negotiations
    .filter((n) => !n.deletedAt)
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));

  const open = (n?: Negotiation) => {
    if (n) setEditing({ ...empty, ...n });
    else setEditing({ ...empty, id: cuid() });
  };

  function selectDebt(id: string) {
    const d = activeDebts.find((x) => String(x.id) === String(id));
    setEditing((f) => ({
      ...(f || { ...empty, id: cuid() }),
      debtId: id || '',
      credor: d?.credor || '',
      novaParcela: num(d?.parcela),
      proposta: d ? `Renegociação da dívida ${d.credor}` : '',
    }));
  }


  const save = async () => {
    if (!editing) return;
    if (!editing.debtId) {
      setMessage('Selecione uma dívida cadastrada. A negociação precisa estar vinculada para atualizar painel e dívida.');
      return;
    }
    if (editing.aceito && num(editing.novaParcela) <= 0) {
      setMessage('Informe a nova parcela para aplicar a negociação aceita.');
      return;
    }
    if (editing.aceito) {
      const d = activeDebts.find((x) => String(x.id) === String(editing.debtId));
      const qtd = parseInt(String((editing as any).qtdParcelas || editing.prazo || 0), 10) || 0;
      const total = num((editing as any).valorAcordado) || (num(editing.novaParcela) > 0 && qtd > 0 ? num(editing.novaParcela) * qtd : num((d as any)?.total));
      const erroParcelas = validarParcelas(total, num(editing.novaParcela), qtd);
      if (erroParcelas) { setMessage(erroParcelas); return; }
    }

    const payload: Negotiation = {
      ...editing,
      id: editing.id || cuid(),
      credor: editing.credor,
      valorAcordado: num((editing as any).valorAcordado) || (num(editing.novaParcela) > 0 && parseInt(String((editing as any).qtdParcelas || editing.prazo || 0), 10) > 0 ? num(editing.novaParcela) * parseInt(String((editing as any).qtdParcelas || editing.prazo || 0), 10) : num((editing as any).valorAcordado)),
      qtdParcelas: parseInt(String((editing as any).qtdParcelas || editing.prazo || 0), 10) || 0,
      novaParcela: num(editing.novaParcela),
      aceito: !!editing.aceito,
    };

    const exists = negotiations.some((x) => String(x.id) === String(payload.id) && !x.deletedAt);
    if (exists) await api.updateNegotiation(payload.id, payload);
    else await api.createNegotiation(payload);

    await loadAll();
    setEditing(null);
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await api.deleteNegotiation(deleteTarget.id);


    setDeleteTarget(null);
    await loadAll();
  };

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-black">Negociações</h1>
          <p className="text-sm text-muted">Negociações vinculadas a dívidas cadastradas.</p>
        </div>
        <Button onClick={() => open()}>+ Nova negociação</Button>
      </div>

      <div className="space-y-3">
        {ativos.length === 0 && (
          <Card>
            <p className="text-sm text-muted">Nenhuma negociação cadastrada.</p>
          </Card>
        )}

        {ativos.map((n) => (
          <Card key={n.id}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="font-black">{n.credor || 'Credor não informado'}</div>
                <div className="text-xs text-muted">
                  {n.data} · {n.canal} · {n.aceito ? '✓ Aceita' : 'Pendente'}
                </div>
                <div className="text-sm mt-1">
                  {n.proposta || 'Sem proposta descrita'}
                </div>
                {num(n.novaParcela) > 0 && (
                  <div className="text-sm font-semibold text-blue-700">
                    Nova parcela: {fmtBRL(num(n.novaParcela))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" onClick={() => open(n)}>Editar</Button>
                <Button variant="danger" onClick={() => setDeleteTarget(n)}>Excluir</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {editing && (
        <Modal
          title={negotiations.some((x) => x.id === editing.id) ? 'Editar negociação' : 'Nova negociação'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button variant="muted" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button onClick={save}>Salvar</Button>
            </>
          }
        >
          <SelectField label="Dívida vinculada" value={editing.debtId || ''} onChange={selectDebt}>
            <option value="">Selecione uma dívida</option>
            {activeDebts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.credor} · Saldo {fmtBRL(num(d.total))} · Parcela {fmtBRL(num(d.parcela))}
              </option>
            ))}
          </SelectField>

          <Field label="Credor" value={editing.credor} onChange={(v) => setEditing({ ...editing, credor: v })} />

          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Data" type="date" value={editing.data} onChange={(v) => setEditing({ ...editing, data: v })} />
            <SelectField label="Canal" value={editing.canal} onChange={(v) => setEditing({ ...editing, canal: v })}>
              {CHANNELS.map((c) => <option key={c}>{c}</option>)}
            </SelectField>
          </div>

          <Field label="Resposta do credor" value={editing.resposta} onChange={(v) => setEditing({ ...editing, resposta: v })} />
          <Field label="Proposta feita" value={editing.proposta} onChange={(v) => setEditing({ ...editing, proposta: v })} />
          <Field label="Valor acordado/consolidado (R$)" type="number" value={(editing as any).valorAcordado || 0} onChange={(v) => setEditing({ ...editing, valorAcordado: parseFloat(v) || 0 } as any)} />
          <Field label="Nova parcela (R$)" type="number" value={editing.novaParcela} onChange={(v) => setEditing({ ...editing, novaParcela: parseFloat(v) || 0 })} />
          <Field label="Prazo" value={editing.prazo} onChange={(v) => setEditing({ ...editing, prazo: v })} />

          <label className="flex items-center gap-2 mb-3 text-sm">
            <input type="checkbox" checked={!!editing.aceito} onChange={(e) => setEditing({ ...editing, aceito: e.target.checked })} />
            Proposta aceita e aplicada à dívida vinculada
          </label>

          <Field label="Próxima ação" value={editing.proximaAcao} onChange={(v) => setEditing({ ...editing, proximaAcao: v })} />
        </Modal>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Excluir negociação"
        message="Deseja excluir esta negociação? Se ela estava aplicada à dívida, o status poderá voltar para PAGAR."
        confirmLabel="Excluir"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />

      <ConfirmModal
        open={!!message}
        title="Atenção"
        message={message || ''}
        confirmLabel="OK"
        onCancel={() => setMessage(null)}
        onConfirm={() => setMessage(null)}
      />
    </>
  );
}
