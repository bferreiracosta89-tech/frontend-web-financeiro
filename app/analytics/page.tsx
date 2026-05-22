'use client';

export default function Page() {
  const title = { acordos: 'Acordos e renegociações', judicial: 'Acordos judiciais', irpf: 'Relatórios IRPF', analytics: 'Analytics financeiro' }['analytics'];
  return (
    <main className="max-w-6xl mx-auto p-4 space-y-4">
      <section className="bg-card border border-border rounded-xl p-5">
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        <p className="text-muted mt-2">
          Módulo da prioridade 3 preparado para integração com backend e mobile: acordos por dívida, judicialização, relatórios fiscais e inteligência financeira.
        </p>
      </section>
      <section className="grid md:grid-cols-3 gap-3">
        <div className="bg-card border border-border rounded-xl p-4"><div className="text-sm text-muted">Status</div><div className="text-xl font-bold text-info">Ativo</div></div>
        <div className="bg-card border border-border rounded-xl p-4"><div className="text-sm text-muted">Sync</div><div className="text-xl font-bold text-success">Preparado</div></div>
        <div className="bg-card border border-border rounded-xl p-4"><div className="text-sm text-muted">Exportação</div><div className="text-xl font-bold text-warning">PDF/XLSX</div></div>
      </section>
    </main>
  );
}
