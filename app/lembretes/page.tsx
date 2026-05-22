"use client";
import { useState } from "react";
import { Card, Button, Field } from "@/components/UI";
import { useStore } from "@/lib/store";
import { api } from "@/lib/api";
import { cuid } from "@/lib/format";
import type { Reminder } from "@/lib/types";

const empty: Reminder = {
  id: "",
  debtId: null,
  titulo: "",
  diaDoMes: 5,
  ativo: true,
  notificationId: "",
};

export default function LembretesPage() {
  const { reminders, debts, loadAll } = useStore();
  const [editing, setEditing] = useState<Reminder | null>(null);

  const ativos = reminders
    .filter((r) => !r.deletedAt)
    .sort((a, b) => a.diaDoMes - b.diaDoMes);
  const dividasAtivas = debts.filter((d) => !d.deletedAt);

  const open = (r?: Reminder) =>
    setEditing(r ? { ...r } : { ...empty, id: cuid() });

  const save = async () => {
    if (!editing) return;
    if (!editing.titulo.trim()) return alert("Informe o título");
    if (reminders.find((x) => x.id === editing.id && !x.deletedAt)) {
      await api.updateReminder(editing.id, editing);
    } else {
      await api.createReminder(editing);
    }
    await loadAll();
    setEditing(null);
  };

  const toggle = async (r: Reminder) => {
    await api.updateReminder(r.id, { ...r, ativo: !r.ativo });
    await loadAll();
  };

  const remove = async (r: Reminder) => {
    if (!confirm(`Excluir lembrete "${r.titulo}"?`)) return;
    await api.deleteReminder(r.id);
    await loadAll();
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">Lembretes</h1>
        <Button onClick={() => open()}>+ Novo</Button>
      </div>

      <Card className="bg-infoBg border-info">
        <p className="text-sm">
          📱 No app mobile, os lembretes disparam notificações locais no dia
          configurado. Na web, ficam aqui como referência visual.
        </p>
      </Card>

      {ativos.length === 0 && (
        <Card>
          <p className="text-muted text-center">Nenhum lembrete cadastrado.</p>
        </Card>
      )}

      {ativos.map((r) => {
        const debt = r.debtId ? debts.find((d) => d.id === r.debtId) : null;
        return (
          <Card key={r.id}>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="font-bold">{r.titulo}</div>
                <div className="text-sm text-muted">
                  Todo dia {r.diaDoMes} do mês
                  {debt && ` · ${debt.credor}`}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={r.ativo}
                    onChange={() => toggle(r)}
                  />
                  Ativo
                </label>
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <Button variant="ghost" onClick={() => open(r)}>
                Editar
              </Button>
              <Button variant="danger" onClick={() => remove(r)}>
                Excluir
              </Button>
            </div>
          </Card>
        );
      })}

      {editing && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-20"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-card rounded-lg p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-4">
              {reminders.find((x) => x.id === editing.id)
                ? "Editar lembrete"
                : "Novo lembrete"}
            </h2>
            <Field
              label="Título do lembrete"
              value={editing.titulo}
              onChange={(v: string) => setEditing({ ...editing, titulo: v })}
            />
            <Field
              label="Dia do mês (1-31)"
              type="number"
              value={editing.diaDoMes}
              onChange={(v: string) =>
                setEditing({
                  ...editing,
                  diaDoMes: Math.max(1, Math.min(31, parseInt(v) || 1)),
                })
              }
            />
            <label className="block mb-3">
              <div className="text-xs text-muted mb-1">
                Vincular a uma dívida (opcional)
              </div>
              <select
                className="w-full bg-bg border border-border rounded px-3 py-2 text-sm"
                value={editing.debtId || ""}
                onChange={(e) =>
                  setEditing({ ...editing, debtId: e.target.value || null })
                }
              >
                <option value="">—</option>
                {dividasAtivas.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.credor}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 mb-3 text-sm">
              <input
                type="checkbox"
                checked={editing.ativo}
                onChange={(e) =>
                  setEditing({ ...editing, ativo: e.target.checked })
                }
              />
              Lembrete ativo
            </label>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button onClick={save}>Salvar</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
