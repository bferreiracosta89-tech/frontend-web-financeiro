'use client';
import Link from 'next/link';
import { Card, Button } from './UI';
import { useStore } from '@/lib/store';

export default function Onboarding() {
  const { income, debts } = useStore();
  const ativos = debts.filter((d) => !d.deletedAt);
  const semRenda = !income || (income.bruto === 0 && income.liquido === 0);
  const semDividas = ativos.length === 0;

  if (!semRenda && !semDividas) return null;

  return (
    <Card className="border-2 border-info bg-infoBg mb-4">
      <div className="font-bold text-lg mb-2">👋 Bem-vindo!</div>
      <p className="text-sm mb-4">
        Para o painel ter sentido, cadastre primeiro sua renda e suas dívidas. Em 3 passos:
      </p>
      <ol className="space-y-3">
        <li className={`p-3 rounded ${semRenda ? 'bg-card' : 'bg-successBg'}`}>
          <div className="flex justify-between items-center">
            <div>
              <strong>1.</strong> {semRenda ? 'Cadastrar' : '✓ Cadastrada'}: Renda e mínimo existencial
            </div>
            {semRenda && <Link href="/renda"><Button>Ir agora</Button></Link>}
          </div>
        </li>
        <li className={`p-3 rounded ${semDividas ? 'bg-card' : 'bg-successBg'}`}>
          <div className="flex justify-between items-center">
            <div>
              <strong>2.</strong> {semDividas ? 'Cadastrar' : `✓ ${ativos.length} dívidas cadastradas`}
            </div>
            {semDividas && <Link href="/dividas"><Button>Ir agora</Button></Link>}
          </div>
        </li>
        <li className="p-3 rounded bg-card">
          <strong>3.</strong> Registrar pagamentos do mês em <Link href="/dividas" className="text-info underline">Dívidas</Link> (botões Pagar/Parcial/Amortizar/Liquidar)
        </li>
      </ol>
    </Card>
  );
}
