'use client';
import { useEffect, useState } from 'react';
import { Card, Button, Field, Section } from '@/components/UI';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { fmtBRL } from '@/lib/format';
import type { Income, MinExistencial } from '@/lib/types';

const emptyInc: Income = {
  bruto: 0, liquido: 0, fontePagadora: '', banco: '', dataRecebimento: '', observacao: '',
};
const emptyMe: MinExistencial = {
  alimentacao: 0, transporte: 0, agua: 0, energia: 0, internet: 0, saude: 0, outros: 0, reserva: 0,
};

export default function RendaPage() {
  const { income, minExist, loadAll } = useStore();
  const [inc, setInc] = useState<Income>(emptyInc);
  const [me, setMe] = useState<MinExistencial>(emptyMe);

  useEffect(() => {
    if (income) setInc(income);
    if (minExist) setMe(minExist);
  }, [income, minExist]);

  const totalMinE = me.alimentacao + me.transporte + me.agua + me.energia + me.internet + me.saude + me.outros;
  const sobra = inc.liquido - totalMinE - me.reserva;

  const save = async () => {
    if (totalMinE + me.reserva > inc.liquido) {
      if (!confirm(`Mínimo existencial + reserva (${fmtBRL(totalMinE + me.reserva)}) é maior que a renda líquida (${fmtBRL(inc.liquido)}). Salvar mesmo assim?`)) return;
    }
    await api.putIncome(inc);
    await api.putMinExist(me);
    await loadAll();
    alert('Salvo!');
  };

  return (
    <>
      <h1 className="text-xl font-bold mb-4">Renda e mínimo existencial</h1>

      <Card>
        <Section title="Renda">
          <Field label="Renda bruta (R$)" type="number" value={inc.bruto}
            onChange={(v) => setInc({ ...inc, bruto: parseFloat(v) || 0 })} />
          <Field label="Renda líquida (R$)" type="number" value={inc.liquido}
            onChange={(v) => setInc({ ...inc, liquido: parseFloat(v) || 0 })} />
          <Field label="Fonte pagadora" value={inc.fontePagadora}
            onChange={(v) => setInc({ ...inc, fontePagadora: v })} />
          <Field label="Banco onde recebe" value={inc.banco}
            onChange={(v) => setInc({ ...inc, banco: v })} />
          <Field label="Dia do recebimento" value={inc.dataRecebimento}
            onChange={(v) => setInc({ ...inc, dataRecebimento: v })} />
        </Section>
      </Card>

      <Card>
        <Section title="Mínimo existencial">
          <p className="text-xs text-muted mb-2">
            Lei 14.181/2021 — valor mínimo de subsistência que NÃO pode ser comprometido com dívidas.
          </p>
          <Field label="Alimentação" type="number" value={me.alimentacao}
            onChange={(v) => setMe({ ...me, alimentacao: parseFloat(v) || 0 })} />
          <Field label="Transporte" type="number" value={me.transporte}
            onChange={(v) => setMe({ ...me, transporte: parseFloat(v) || 0 })} />
          <Field label="Água" type="number" value={me.agua}
            onChange={(v) => setMe({ ...me, agua: parseFloat(v) || 0 })} />
          <Field label="Energia elétrica" type="number" value={me.energia}
            onChange={(v) => setMe({ ...me, energia: parseFloat(v) || 0 })} />
          <Field label="Internet / telefone" type="number" value={me.internet}
            onChange={(v) => setMe({ ...me, internet: parseFloat(v) || 0 })} />
          <Field label="Saúde / medicamentos" type="number" value={me.saude}
            onChange={(v) => setMe({ ...me, saude: parseFloat(v) || 0 })} />
          <Field label="Outros essenciais" type="number" value={me.outros}
            onChange={(v) => setMe({ ...me, outros: parseFloat(v) || 0 })} />

          <div className="mt-2 p-3 bg-warningBg rounded">
            <span className="text-warning font-bold">Total mínimo existencial: {fmtBRL(totalMinE)}</span>
          </div>
        </Section>

        <Section title="Reserva mensal">
          <Field label="Reserva (R$)" type="number" value={me.reserva}
            onChange={(v) => setMe({ ...me, reserva: parseFloat(v) || 0 })} />
          <p className="text-xs text-muted">Recomenda-se 5–10% da renda.</p>
        </Section>

        <div className={`p-3 rounded mt-2 ${sobra >= 0 ? 'bg-successBg' : 'bg-dangerBg'}`}>
          <span className={`font-bold ${sobra >= 0 ? 'text-success' : 'text-danger'}`}>
            Capacidade para pagar dívidas: {fmtBRL(Math.max(0, sobra))}
          </span>
        </div>
      </Card>

      <Button onClick={save}>Salvar</Button>
    </>
  );
}
