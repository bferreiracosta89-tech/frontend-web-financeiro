'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button, Field } from '@/components/UI';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import { cuid } from '@/lib/format';

type Step = 'boas-vindas' | 'renda' | 'minimo' | 'divida' | 'fim';

export default function Onboarding() {
  const router = useRouter();
  const loadAll = useStore((s) => s.loadAll);
  const [step, setStep] = useState<Step>('boas-vindas');

  const [liquido, setLiquido] = useState('');
  const [bruto, setBruto] = useState('');
  const [alimentacao, setAlimentacao] = useState('');
  const [transporte, setTransporte] = useState('');
  const [moradia, setMoradia] = useState('');
  const [saude, setSaude] = useState('');
  const [credor, setCredor] = useState('');
  const [total, setTotal] = useState('');
  const [parcela, setParcela] = useState('');

  const saveRenda = async () => {
    const l = parseFloat(liquido || '0');
    if (l <= 0) { alert('Informe a renda líquida'); return; }
    await api.putIncome({
      liquido: l, bruto: parseFloat(bruto || String(l)),
      fontePagadora: '', banco: '', dataRecebimento: '', observacao: '',
    });
    setStep('minimo');
  };
  const saveMin = async () => {
    const m = parseFloat(moradia || '0');
    await api.putMinExist({
      alimentacao: parseFloat(alimentacao || '0'),
      transporte:  parseFloat(transporte || '0'),
      agua: m/3, energia: m/3, internet: m/3,
      saude: parseFloat(saude || '0'),
      outros: 0, reserva: 0,
    });
    setStep('divida');
  };
  const saveDivida = async () => {
    if (!credor.trim()) { setStep('fim'); return; }
    await api.createDebt({
      id: cuid(), credor, tipo: 'Empréstimo',
      total: parseFloat(total || '0'),
      parcela: parseFloat(parcela || '0'),
      vencimento: '', status: 'PAGAR', prioridade: 'MEDIA',
      garantia: false, observacao: '',
      numeroContrato: '', valorTotal: parseFloat(total || '0'),
      taxaJuros: 0, qtdParcelas: 0, parcelasPagas: 0,
    });
    setStep('fim');
  };
  const finish = async () => {
    localStorage.setItem('crf_onboarding_done', '1');
    await loadAll();
    router.replace('/');
  };

  return (
    <div className="max-w-md mx-auto">
      <Card>
        {step === 'boas-vindas' && (
          <>
            <h1 className="text-2xl font-bold mb-2">Bem-vindo!</h1>
            <p className="text-sm text-muted mb-4">
              Vamos configurar seu controle em 3 passos. Tudo pode ser editado depois.
            </p>
            <ol className="text-sm space-y-2 mb-6">
              <li>1. Sua renda líquida</li>
              <li>2. Mínimo existencial</li>
              <li>3. Primeira dívida</li>
            </ol>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={finish}>Pular</Button>
              <Button onClick={() => setStep('renda')}>Começar →</Button>
            </div>
          </>
        )}
        {step === 'renda' && (
          <>
            <h2 className="text-xl font-bold mb-2">Passo 1: Renda</h2>
            <p className="text-sm text-muted mb-4">Quanto cai líquido na sua conta.</p>
            <Field label="Renda líquida (R$)" type="number" value={liquido} onChange={setLiquido} />
            <Field label="Renda bruta (opcional)" type="number" value={bruto} onChange={setBruto} />
            <div className="flex gap-2 mt-4">
              <Button variant="ghost" onClick={() => setStep('boas-vindas')}>← Voltar</Button>
              <Button onClick={saveRenda}>Próximo →</Button>
            </div>
          </>
        )}
        {step === 'minimo' && (
          <>
            <h2 className="text-xl font-bold mb-2">Passo 2: Mínimo existencial</h2>
            <p className="text-sm text-muted mb-4">
              O quanto você precisa por mês. A Lei 14.181/2021 protege esses valores.
            </p>
            <Field label="Alimentação (R$)" type="number" value={alimentacao} onChange={setAlimentacao} />
            <Field label="Transporte (R$)" type="number" value={transporte} onChange={setTransporte} />
            <Field label="Moradia: água+energia+internet (R$)" type="number" value={moradia} onChange={setMoradia} />
            <Field label="Saúde (R$)" type="number" value={saude} onChange={setSaude} />
            <div className="flex gap-2 mt-4">
              <Button variant="ghost" onClick={() => setStep('renda')}>← Voltar</Button>
              <Button onClick={saveMin}>Próximo →</Button>
            </div>
          </>
        )}
        {step === 'divida' && (
          <>
            <h2 className="text-xl font-bold mb-2">Passo 3: Primeira dívida</h2>
            <p className="text-sm text-muted mb-4">Pule se preferir cadastrar tudo pela aba Dívidas.</p>
            <Field label="Credor (BB, Itaú, ...)" value={credor} onChange={setCredor} />
            <Field label="Saldo devedor (R$)" type="number" value={total} onChange={setTotal} />
            <Field label="Parcela mensal (R$)" type="number" value={parcela} onChange={setParcela} />
            <div className="flex gap-2 mt-4">
              <Button variant="ghost" onClick={() => setStep('minimo')}>← Voltar</Button>
              <Button onClick={saveDivida}>Concluir</Button>
            </div>
          </>
        )}
        {step === 'fim' && (
          <>
            <h2 className="text-2xl font-bold mb-2">✓ Tudo pronto!</h2>
            <p className="text-sm text-muted mb-4">
              Adicione mais dívidas, gastos diários e contas pelas abas. Use "Mês a Mês" para acompanhar pagamentos.
            </p>
            <Button onClick={finish}>Ir para o painel</Button>
          </>
        )}
      </Card>
    </div>
  );
}
