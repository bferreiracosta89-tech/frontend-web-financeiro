export type DebtStatus = 'PAGAR' | 'NEGOCIAR' | 'PAUSADO' | 'QUITADO' | 'JUDICIAL' | 'ACORDADO';
export type AccountKind = 'CONTA_CORRENTE' | 'CARTAO_CREDITO';
export type PaymentMethod = 'Dinheiro' | 'Pix' | 'Débito' | 'Crédito' | 'Boleto' | 'Outro';

export interface Income {
  id?: string; bruto: number; liquido: number;
  fontePagadora: string; banco: string; dataRecebimento: string; observacao: string;
  updatedAt?: string;
}
export interface MinExistencial {
  id?: string;
  alimentacao: number; transporte: number; agua: number; energia: number;
  internet: number; saude: number; outros: number; reserva: number;
  updatedAt?: string;
}
export interface Debt {
  id: string; credor: string; tipo: string; total: number; parcela: number;
  vencimento: string; status: DebtStatus; prioridade: 'ALTA'|'MEDIA'|'BAIXA';
  garantia: boolean; observacao: string;
  numeroContrato: string; valorTotal: number; taxaJuros: number;
  qtdParcelas: number; parcelasPagas: number;
  statusAnterior?: string | null;
  totalAnterior?: number | null;
  valorTotalAnterior?: number | null;
  parcelaAnterior?: number | null;
  qtdParcelasAnterior?: number | null;
  parcelasPagasAnterior?: number | null;
  updatedAt?: string; deletedAt?: string | null;
}
export interface CardPurchase {
  id: string; debtId: string;
  descricao: string; estabelecimento: string; dataCompra: string;
  valorTotal: number; qtdParcelas: number; parcelasPagas: number;
  valorParcela: number; primeiraParcela: string; observacao: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface Expense {
  id: string; data: string; descricao: string; categoria: string;
  valor: number; formaPagamento: PaymentMethod;
  accountId: string | null; parcelado: boolean; qtdParcelas: number;
  cardPurchaseId: string | null; observacao: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface Account {
  id: string; nome: string; tipo: AccountKind;
  limiteTotal: number; diaFechamento: number; diaVencimento: number;
  observacao: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface Negotiation {
  id: string; debtId?: string | null; credor: string; data: string; canal: string;
  resposta: string; proposta: string; novaParcela: number;
  valorOriginal?: number; valorAcordado?: number; qtdParcelas?: number; parcelasPagas?: number;
  prazo: string; aceito: boolean; proximaAcao: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface LegalPlan {
  id?: string;
  protocolado: boolean; local: string; dataProtocolo: string;
  numero: string; dataAudiencia: string; status: string; observacao: string;
  updatedAt?: string;
}
export interface Reminder {
  id: string; debtId: string | null; titulo: string;
  diaDoMes: number; ativo: boolean; notificationId: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface AuthUser { id: string; email: string; name?: string; picture?: string; }

export type PaymentType = 'PARCELA' | 'AMORTIZACAO' | 'LIQUIDACAO' | 'PARCIAL' | 'NAO_PAGO';

export interface Payment {
  id: string;
  debtId: string;
  competencia: string;       // "YYYY-MM"
  dataPagamento: string;     // "YYYY-MM-DD"
  valorPago: number;
  tipo: PaymentType;
  amortizacaoModo?: 'PROXIMAS' | 'ULTIMAS' | '';
  juros: number;
  desconto: number;
  observacao: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface PaymentMatrix {
  ano: string;
  months: string[];
  debts: Debt[];
  cells: Record<string, Payment[]>;
}


export interface Agreement {
  id: string; debtId?: string | null; debtCredor?: string; tipo: string; status: string;
  dataAcordo: string; valorOriginal: number; valorAcordado: number; desconto: number;
  novaParcela: number; qtdParcelas: number; parcelasPagas: number; primeiroVencimento: string;
  canal: string; homologado: boolean; substituiDivida: boolean; observacao: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface LegalAgreement {
  id: string; debtId?: string | null; numeroProcesso: string; orgao: string; vara: string;
  dataAudiencia: string; dataHomologacao: string; status: string; valorConsolidado: number;
  parcelaJudicial: number; qtdParcelas: number; parcelasPagas: number; primeiroVencimento: string;
  credoresIncluidos: string; substituiDividas: boolean; observacao: string;
  updatedAt?: string; deletedAt?: string | null;
}
export interface TaxReport {
  id: string; ano: number; rendimentos: number; dividasDeclaraveis: number; pagamentosEfetuados: number;
  jurosPagos: number; descontosObtidos: number; bancos: string; observacao: string;
  updatedAt?: string; deletedAt?: string | null;
}
