'use client';
import { useEffect, useMemo, useState } from 'react';
import { Card, Button, Field, Section, ConfirmModal } from '@/components/UI';
import PaymentModal from '@/components/PaymentModal';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { fmtBRL } from '@/lib/format';
import type { Debt, Payment, PaymentType } from '@/lib/types';

const ym = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
};

function normPayment(p: any) {
  return {
    ...p,
    debtId: p.debtId ?? p.debt_id,
    valorPago: Number(p.valorPago ?? p.valor_pago ?? 0),
    dataPagamento: p.dataPagamento ?? p.data_pagamento ?? p.data ?? '',
  };
}

export default function PagamentosPage(){
  const { payments, loadAll } = useStore();
  const [comp,setComp] = useState(ym());
  const [groups,setGroups] = useState<any[]>([]);
  const [del,setDel] = useState<Payment|null>(null);
  const [selectedDebtId,setSelectedDebtId] = useState<string | null>(null);
  const [modal,setModal] = useState<{ debt: Debt; tipo: PaymentType } | null>(null);

  async function refresh(){
    await loadAll().catch(()=>{});
    const rows = await (api as any).listPaymentsByDebt(comp).catch(()=>[]);
    setGroups(Array.isArray(rows) ? rows : []);
  }

  useEffect(()=>{ refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ },[comp]);

  const selectedGroup = selectedDebtId
    ? groups.find((g:any)=>String(g.debtId)===String(selectedDebtId)) || null
    : null;

  const selectedDebt = selectedGroup
    ? ({ ...(selectedGroup.debt || {}), id: selectedGroup.debtId, credor: selectedGroup.credor, status: selectedGroup.status, parcela: selectedGroup.parcela, total: selectedGroup.saldo, qtdParcelas: selectedGroup.qtdParcelas, parcelasPagas: selectedGroup.parcelasPagas } as any)
    : null;

  const list = useMemo(()=>groups.flatMap((g:any)=>(g.pagamentos||[]).map(normPayment)),[groups]);
  const total = list.filter((p:any)=>p.tipo!=='NAO_PAGO').reduce((a:number,p:any)=>a+Number(p.valorPago||0),0);

  async function remove(){
    if(!del) return;
    await (api as any).deletePayment((del as any).id);
    setDel(null);
    await refresh();
  }

  function openPayment(debt: Debt, tipo: PaymentType) {
    setSelectedDebtId(String((debt as any).id));
    setModal({ debt, tipo });
  }

  const selectedPayments = selectedGroup
    ? (selectedGroup.pagamentos || []).map(normPayment).sort((a:any,b:any)=>String(b.competencia||'').localeCompare(String(a.competencia||'')))
    : [];

  return <>
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
      <div>
        <h1 className="text-2xl font-black">Pagamentos por dívida</h1>
        <p className="text-sm text-muted">Escolha uma dívida, registre pagamentos e acompanhe o histórico por competência. Dívidas excluídas continuam visíveis aqui enquanto houver histórico.</p>
      </div>
      <Field label="Competência" value={comp} onChange={setComp}/>
    </div>

    <div className="grid md:grid-cols-3 gap-4 mb-4">
      <Card><div className="text-xs text-muted">Total pago no mês</div><div className="text-2xl font-black text-success">{fmtBRL(total)}</div></Card>
      <Card><div className="text-xs text-muted">Registros no mês</div><div className="text-2xl font-black">{list.length}</div></Card>
      <Card><div className="text-xs text-muted">Não pagos</div><div className="text-2xl font-black text-danger">{list.filter((p:any)=>p.tipo==='NAO_PAGO').length}</div></Card>
    </div>

    {!selectedDebt && <Section title="Dívidas e histórico">
      <div className="space-y-3 mb-4">
        {groups.length===0 && <Card><p className="text-sm text-muted">Nenhuma dívida ou histórico de pagamento encontrado.</p></Card>}
        {groups.map((g:any)=><Card key={g.debtId} className={g.deletedAt ? 'opacity-80' : ''}>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <button className="text-left flex-1" onClick={()=>setSelectedDebtId(String(g.debtId))}>
              <div className="font-black">{g.credor} {g.deletedAt && <span className="text-xs text-warning"> · dívida excluída</span>}</div>
              <div className="text-xs text-muted">
                Saldo {fmtBRL(Number(g.saldo||0))} · Parcela {fmtBRL(Number(g.parcela||0))} · Pago no mês {fmtBRL(Number(g.pago||0))} · Restante {fmtBRL(Number(g.restante||0))} · {g.status}
              </div>
            </button>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={()=>setSelectedDebtId(String(g.debtId))}>Histórico</Button>
              {!g.deletedAt && <Button onClick={()=>openPayment(({ ...(g.debt || {}), id: g.debtId, credor: g.credor, status: g.status, parcela: g.parcela, total: g.saldo } as any), 'PARCELA')}>Pagar</Button>}
            </div>
          </div>
        </Card>)}
      </div>
    </Section>}

    {selectedDebt && <>
      <div className="mb-3"><Button variant="ghost" onClick={()=>setSelectedDebtId(null)}>← Voltar para dívidas</Button></div>
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">{selectedDebt.credor}</h2>
            <div className="text-xs text-muted">{selectedDebt.tipo || 'Dívida'} · {selectedDebt.status} {selectedGroup?.deletedAt ? '· dívida excluída' : ''}</div>
          </div>
          {!selectedGroup?.deletedAt && <div className="flex flex-wrap gap-2">
            <Button onClick={()=>openPayment(selectedDebt, 'PARCELA')}>Pagar parcela</Button>
            <Button variant="ghost" onClick={()=>openPayment(selectedDebt, 'PARCIAL')}>Parcial</Button>
            <Button variant="ghost" onClick={()=>openPayment(selectedDebt, 'AMORTIZACAO')}>Amortizar</Button>
            <Button variant="ghost" onClick={()=>openPayment(selectedDebt, 'LIQUIDACAO')}>Liquidar</Button>
            <Button variant="danger" onClick={()=>openPayment(selectedDebt, 'NAO_PAGO')}>Não paguei</Button>
          </div>}
        </div>
      </Card>
      <div className="grid md:grid-cols-4 gap-4 my-4">
        <Card><div className="text-xs text-muted">Saldo</div><div className="font-black">{fmtBRL(Number(selectedDebt.total || selectedDebt.valorTotal || 0))}</div></Card>
        <Card><div className="text-xs text-muted">Parcela</div><div className="font-black">{fmtBRL(Number(selectedDebt.parcela || 0))}</div></Card>
        <Card><div className="text-xs text-muted">Parcelas</div><div className="font-black">{Number(selectedDebt.parcelasPagas||0)} / {Number(selectedDebt.qtdParcelas||0)}</div></Card>
        <Card><div className="text-xs text-muted">Pago no mês</div><div className="font-black text-success">{fmtBRL(selectedPayments.filter((p:any)=>p.tipo!=='NAO_PAGO'&&p.competencia===comp).reduce((a:number,p:any)=>a+Number(p.valorPago||0),0))}</div></Card>
      </div>
      <Section title="Histórico da dívida">
        <div className="space-y-3">
          {selectedPayments.length===0 && <Card><p className="text-sm text-muted">Nenhum pagamento registrado para esta dívida.</p></Card>}
          {selectedPayments.map((p:any)=><Card key={p.id}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <div className="font-black">{p.competencia} · {p.tipo}</div>
                <div className="text-xs text-muted">{p.dataPagamento||'sem data'} {p.amortizacaoModo ? `· ${p.amortizacaoModo}` : ''}</div>
                {p.observacao && <div className="text-sm mt-1">{p.observacao}</div>}
              </div>
              <div className="flex items-center gap-2">
                <div className="font-black text-success">{p.tipo==='NAO_PAGO'?'Não pago':fmtBRL(p.valorPago||0)}</div>
                <Button variant="danger" onClick={()=>setDel(p)}>Excluir</Button>
              </div>
            </div>
          </Card>)}
        </div>
      </Section>
    </>}

    {modal && <PaymentModal debt={modal.debt} tipo={modal.tipo} onClose={()=>setModal(null)} onDone={async()=>{ setModal(null); await refresh(); }} />}
    <ConfirmModal open={!!del} title="Excluir pagamento" message="Excluir este registro reverte o efeito no saldo da dívida, mas o histórico só sai quando você confirmar a exclusão." confirmLabel="Excluir" danger onCancel={()=>setDel(null)} onConfirm={remove}/>
  </>;
}
