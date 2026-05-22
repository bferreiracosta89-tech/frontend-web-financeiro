'use client';
import * as XLSX from 'xlsx';
import { useStore } from './store';
import { api } from './api';

const fmtBRL = (n: number) =>
  (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export async function exportXlsx(): Promise<void> {
  const s = useStore.getState();

  // Resumo
  const me = s.minExist;
  const totalMinE = me ? (me.alimentacao+me.transporte+me.agua+me.energia+me.internet+me.saude+me.outros) : 0;
  const ativos = s.debts.filter((d) => !d.deletedAt);
  const totalPagas = ativos.filter((d) => !['QUITADO','CANCELADO','PAUSADO','JUDICIAL'].includes(String(d.status || '').toUpperCase())).reduce((a, d) => a + (d.parcela||0), 0);
  const totalSaldo = ativos.reduce((a, d) => a + (d.total||0), 0);
  const liquido = s.income?.liquido || 0;

  const resumoAOA = [
    ['Resumo da situação financeira'],
    ['Gerado em', new Date().toLocaleString('pt-BR')],
    [],
    ['Renda bruta',         fmtBRL(s.income?.bruto   || 0)],
    ['Renda líquida',       fmtBRL(liquido)],
    ['Mínimo existencial',  fmtBRL(totalMinE)],
    ['Reserva mensal',      fmtBRL(me?.reserva || 0)],
    ['Capacidade teórica',  fmtBRL(liquido - totalMinE - (me?.reserva||0))],
    [],
    ['Total parcelas previstas no mês', fmtBRL(totalPagas)],
    ['Saldo devedor total',    fmtBRL(totalSaldo)],
    ['Comprometimento (%)',    liquido ? `${((totalPagas/liquido)*100).toFixed(1)}%` : '-'],
  ];

  const dividasAOA: any[][] = [
    ['Credor','Tipo','Status','Contrato','Parcela','Saldo','Total contratado',
     'Juros %','Qtd parcelas','Parcelas pagas','Vencimento','Garantia','Observação']
  ];
  for (const d of ativos) dividasAOA.push([
    d.credor, d.tipo, d.status, d.numeroContrato, d.parcela, d.total, d.valorTotal,
    d.taxaJuros, d.qtdParcelas, d.parcelasPagas, d.vencimento,
    d.garantia ? 'SIM' : 'NÃO', d.observacao,
  ]);

  // Cartões
  const cardsAtivos = s.cardPurchases.filter((c) => !c.deletedAt);
  const cartoesAOA: any[][] = [
    ['Cartão','Descrição','Estabelecimento','Data','Valor total','Parcelas','Pagas','Valor parcela','1ª parcela','Obs']
  ];
  for (const c of cardsAtivos) {
    const cart = s.debts.find((d) => d.id === c.debtId);
    cartoesAOA.push([
      cart?.credor || '?', c.descricao, c.estabelecimento, c.dataCompra,
      c.valorTotal, c.qtdParcelas, c.parcelasPagas, c.valorParcela,
      c.primeiraParcela, c.observacao,
    ]);
  }

  // Gastos
  const gastosAOA: any[][] = [
    ['Data','Descrição','Categoria','Valor','Forma','Conta/Cartão','Parcelado','Parcelas','Obs']
  ];
  for (const e of s.expenses.filter((e) => !e.deletedAt)) {
    const acc = s.accounts.find((a) => a.id === e.accountId);
    gastosAOA.push([
      e.data, e.descricao, e.categoria, e.valor, e.formaPagamento,
      acc?.nome || '', e.parcelado ? 'SIM' : 'NÃO', e.qtdParcelas, e.observacao,
    ]);
  }

  // Negociações
  const negsAOA: any[][] = [
    ['Credor','Data','Canal','Resposta','Proposta','Nova parcela','Prazo','Aceito','Próxima ação']
  ];
  for (const n of s.negotiations.filter((n) => !n.deletedAt)) {
    negsAOA.push([
      n.credor, n.data, n.canal, n.resposta, n.proposta,
      n.novaParcela, n.prazo, n.aceito ? 'SIM' : 'NÃO', n.proximaAcao,
    ]);
  }

  // Pagamentos
  const payments = await (api as any).listPayments();
  const pagamentosAOA: any[][] = [
    ['Credor','Competência','Tipo','Data pagamento','Valor pago','Juros','Desconto','Observação']
  ];
  for (const p of payments) {
    const d = s.debts.find((x) => x.id === p.debtId);
    pagamentosAOA.push([
      d?.credor || '?', p.competencia, p.tipo, p.dataPagamento,
      p.valorPago, p.juros, p.desconto, p.observacao,
    ]);
  }

  // Resumo por competência
  const meses = Array.from(new Set(payments.map((p: any) => p.competencia))).sort().reverse() as string[];
  const resumoPagAOA: any[][] = [['Competência','Total pago','Total amortizado','# pagamentos']];
  for (const m of meses) {
    const ps = payments.filter((p: any) => p.competencia === m);
    const pago = ps.filter((p: any) => ['PARCELA','PARCIAL','LIQUIDACAO'].includes(p.tipo))
                   .reduce((a: number, p: any) => a + p.valorPago, 0);
    const amort = ps.filter((p: any) => p.tipo === 'AMORTIZACAO')
                    .reduce((a: number, p: any) => a + p.valorPago, 0);
    resumoPagAOA.push([m, pago, amort, ps.length]);
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumoAOA),     'Resumo');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dividasAOA),    'Dívidas');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cartoesAOA),    'Cartões');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gastosAOA),     'Gastos');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(negsAOA),       'Negociações');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(pagamentosAOA), 'Pagamentos');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(resumoPagAOA),  'Resumo Pagamentos');

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  XLSX.writeFile(wb, `restauracao-${stamp}.xlsx`);
}
