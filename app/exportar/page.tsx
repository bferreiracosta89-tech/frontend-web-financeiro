"use client";
import { useState } from "react";
import { Card, Button, Section, Modal } from "@/components/UI";
import { useStore } from "@/lib/store";
import { exportXlsx } from "@/lib/xlsx";
export default function ExportarPage() {
  const s = useStore();
  const [msg, setMsg] = useState<string | null>(null);
  async function json() {
    const payload = {
      generatedAt: new Date().toISOString(),
      data: {
        income: s.income,
        minExist: s.minExist,
        debts: s.debts,
        expenses: s.expenses,
        accounts: s.accounts,
        negotiations: s.negotiations,
        payments: s.payments,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `backup-restauracao-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg(
      "Backup JSON gerado. Use como cópia de segurança, não como relatório oficial.",
    );
  }
  async function xlsx() {
    await exportXlsx();
    setMsg("Planilha XLSX gerada.");
  }
  return (
    <>
      <h1 className="text-2xl font-black mb-4">Exportar</h1>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <Section title="Planilha completa">
            <p className="text-sm text-muted mb-4">
              Gera XLSX com resumo, dívidas, pagamentos, gastos, cartões e
              negociações.
            </p>
            <Button onClick={xlsx}>Baixar XLSX</Button>
          </Section>
        </Card>
        <Card>
          <Section title="Backup técnico">
            <p className="text-sm text-muted mb-4">
              Exporta JSON para guarda local. Não substitui relatório PDF.
            </p>
            <Button variant="ghost" onClick={json}>
              Baixar JSON
            </Button>
          </Section>
        </Card>
        <Card>
          <Section title="Relatórios oficiais">
            <p className="text-sm text-muted mb-4">
              IRPF e dossiê jurídico ficam nas telas próprias.
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  location.href = "/irpf";
                }}
              >
                IRPF
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  location.href = "/juridico";
                }}
              >
                Jurídico
              </Button>
            </div>
          </Section>
        </Card>
      </div>
      {msg && (
        <Modal
          title="Exportação"
          onClose={() => setMsg(null)}
          footer={<Button onClick={() => setMsg(null)}>OK</Button>}
        >
          <p className="text-sm text-muted">{msg}</p>
        </Modal>
      )}
    </>
  );
}
