'use client';
import { useEffect, useMemo, useState } from 'react';
import { Card, Button, Field } from './UI';
import { api } from '@/lib/api';
import { cuid, fmtBRL, todayISO } from '@/lib/format';
import type { Debt, PaymentType } from '@/lib/types';

interface Props {
  debt: Debt;
  tipo: PaymentType;
  onClose: () => void;
  onDone: () => void; // chamado após salvar
}

const TITLES: Record<PaymentType,string> = {
  PARCELA:     'Registrar pagamento de parcela',
  PARCIAL:     'Pagamento parcial',
  AMORTIZACAO: 'Amortização extra',
  LIQUIDACAO:  'Liquidar dívida',
  NAO_PAGO:    'Marcar mês como NÃO PAGO',
};
const DESCS: Record<PaymentType,string> = {
  PARCELA:     'Abate o valor do saldo e incrementa as parcelas pagas.',
  PARCIAL:     'Pagou menos que a parcela cheia. Abate só o que pagou.',
  AMORTIZACAO: 'Pagamento extra além da parcela. Abate do saldo, não conta como parcela.',
  LIQUIDACAO:  'Quitação final. Zera o saldo e marca como QUITADA. Informe o desconto se houve.',
  NAO_PAGO:    'Registra que neste mês NÃO houve pagamento. Saldo permanece.',
};

const currentYM = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
};

export default function PaymentModal({ debt, tipo, onClose, onDone }: Props) {
  const [comp, setComp] = useState(currentYM());
  const [data, setData] = useState(tipo === 'NAO_PAGO' ? '' : todayISO());
  const [valor, setValor] = useState(
    tipo === 'PARCELA'    ? String(debt.parcela || 0) :
    tipo === 'LIQUIDACAO' ? String(debt.total   || 0) : ''
  );
  const [paidInCompetence, setPaidInCompetence] = useState(0);
  const [juros, setJuros] = useState('');
  const [desconto, setDesconto] = useState('');
  const [obs, setObs] = useState('');
  const [amortizacaoModo, setAmortizacaoModo] = useState<'PROXIMAS' | 'ULTIMAS'>('ULTIMAS');
  const [saving, setSaving] = useState(false);


  useEffect(() => {
    let cancelled = false;
    async function loadPaid() {
      try {
        const payments = await (api as any).listPayments({ debtId: debt.id, competencia: comp });
        if (cancelled) return;
        const paid = (payments || [])
          .filter((p: any) => p.tipo !== 'NAO_PAGO' && !p.deletedAt)
          .reduce((acc: number, p: any) => acc + Number(p.valorPago || 0), 0);
        setPaidInCompetence(paid);
        if (tipo === 'PARCELA') {
          setValor(String(Math.max(0, Number(debt.parcela || 0) - paid)));
        }
      } catch {
        if (!cancelled) setPaidInCompetence(0);
      }
    }
    loadPaid();
    return () => { cancelled = true; };
  }, [debt.id, debt.parcela, comp, tipo]);

  const remainingInstallment = useMemo(
    () => Math.max(0, Number(debt.parcela || 0) - paidInCompetence),
    [debt.parcela, paidInCompetence],
  );

  const v = parseFloat(valor || '0') || 0;
  const efeito = (() => {
    switch (tipo) {
      case 'PARCELA':     return `Restante da parcela do mês: ${fmtBRL(remainingInstallment)}. Saldo: ${fmtBRL(debt.total)} → ${fmtBRL(Math.max(0, debt.total - v))}`;
      case 'PARCIAL':
      case 'AMORTIZACAO': return amortizacaoModo === 'ULTIMAS' ? `Reduz últimas parcelas. Saldo: ${fmtBRL(debt.total)} → ${fmtBRL(Math.max(0, debt.total - v))}` : `Reduz valor das próximas parcelas. Saldo: ${fmtBRL(debt.total)} → ${fmtBRL(Math.max(0, debt.total - v))}`;
      case 'LIQUIDACAO':  return `Saldo: ${fmtBRL(debt.total)} → ${fmtBRL(0)} · Status: QUITADO`;
      case 'NAO_PAGO':    return `Saldo permanece em ${fmtBRL(debt.total)} · só histórico.`;
    }
  })();

  const save = async () => {
    if (!comp.match(/^\d{4}-\d{2}$/)) { alert('Competência inválida (YYYY-MM)'); return; }
    if (tipo !== 'NAO_PAGO' && v <= 0) { alert('Informe o valor pago'); return; }
    setSaving(true);
    try {
      await (api as any).createPayment({
        id: cuid(),
        debtId: debt.id,
        competencia: comp,
        dataPagamento: data,
        valorPago: v,
        tipo,
        juros: parseFloat(juros||'0') || 0,
        desconto: parseFloat(desconto||'0') || 0,
        amortizacaoModo: tipo === 'AMORTIZACAO' ? amortizacaoModo : '',
        observacao: obs,
      });
      onDone();
      onClose();
    } catch (e: any) {
      alert('Erro: ' + e.message);
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-30" onClick={onClose}>
      <div className="bg-card rounded-lg p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto"
           onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold">{TITLES[tipo]}</h2>
        <div className="text-info font-bold">{debt.credor}</div>
        <p className="text-xs text-muted mt-2 mb-4">{DESCS[tipo]}</p>

        <Field label="Competência (YYYY-MM)" value={comp} onChange={setComp} />
        {tipo === 'PARCELA' && paidInCompetence > 0 && (
          <div className="text-xs text-muted mb-2">
            Já pago no mês: {fmtBRL(paidInCompetence)} · Restante da parcela: {fmtBRL(remainingInstallment)}
          </div>
        )}
        {tipo !== 'NAO_PAGO' && (
          <>
            <Field label="Data do pagamento" type="date" value={data} onChange={setData} />
            <Field label="Valor pago (R$)" type="number" value={valor} onChange={setValor} />
          </>
        )}
        {(tipo === 'PARCELA' || tipo === 'PARCIAL') && (
          <Field label="Juros/multa pagos junto (R$)" type="number" value={juros} onChange={setJuros} />
        )}
        {tipo === 'LIQUIDACAO' && (
          <Field label="Desconto obtido (R$)" type="number" value={desconto} onChange={setDesconto} />
        )}

        {tipo === 'AMORTIZACAO' && (
          <label className="block mb-3">
            <div className="text-xs text-muted mb-1">Como amortizar?</div>
            <select
              className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
              value={amortizacaoModo}
              onChange={(e) => setAmortizacaoModo(e.target.value as 'PROXIMAS' | 'ULTIMAS')}
            >
              <option value="ULTIMAS">Reduzir últimas parcelas / prazo</option>
              <option value="PROXIMAS">Reduzir valor das próximas parcelas</option>
            </select>
          </label>
        )}

        <Field label="Observação" value={obs} onChange={setObs} />

        <div className="bg-infoBg p-3 rounded mt-2 mb-4">
          <div className="text-xs uppercase font-bold text-info">Efeito no saldo</div>
          <div className="text-sm">{efeito}</div>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>{saving ? 'Salvando…' : 'Confirmar'}</Button>
        </div>
      </div>
    </div>
  );
}
