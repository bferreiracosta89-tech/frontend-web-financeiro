"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, Section, Button } from "@/components/UI";

export default function UsuariosPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("Senha@123");
  const [active, setActive] = useState(true);
  const [message, setMessage] = useState("");

  async function load() {
    setUsers(await api.listUsers().catch(() => []));
    setSessions(await api.listSessions().catch(() => []));
  }
  useEffect(() => {
    load();
  }, []);

  function reset() {
    setEditing(null);
    setEmail("");
    setName("");
    setPassword("Senha@123");
    setActive(true);
  }
  function edit(u: any) {
    setEditing(u);
    setEmail(u.email || "");
    setName(u.name || "");
    setPassword("");
    setActive(Boolean(u.active));
  }

  async function saveUser() {
    try {
      if (!email.trim()) return setMessage("Informe o e-mail do usuário.");
      if (!editing && (!password || password.length < 6))
        return setMessage("A senha precisa ter pelo menos 6 caracteres.");
      const payload: any = {
        email: email.trim(),
        name: name || email,
        role: "OPERADOR",
        profile: "OPERADOR",
        active,
      };
      if (password) payload.password = password;
      if (editing?.id) await (api as any).updateUser(editing.id, payload);
      else await api.createUser(payload);
      setMessage(
        editing ? "Usuário atualizado." : "Usuário criado com sucesso.",
      );
      reset();
      await load();
    } catch (e: any) {
      setMessage(e?.message || "Falha ao salvar usuário.");
    }
  }

  async function removeUser(u: any) {
    if (!confirm(`Desativar ${u.email}?`)) return;
    try {
      await (api as any).deleteUser(u.id);
      await load();
      setMessage("Usuário desativado.");
    } catch (e: any) {
      setMessage(e?.message || "Falha ao excluir usuário.");
    }
  }

  return (
    <div>
      <Card>
        <Section title={editing ? "Editar usuário" : "Novo usuário"}>
          <div className="grid md:grid-cols-4 gap-2">
            <input
              className="border border-border rounded p-2"
              placeholder="Nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              className="border border-border rounded p-2"
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="border border-border rounded p-2"
              placeholder={editing ? "Nova senha (opcional)" : "Senha"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />{" "}
              Ativo
            </label>
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={saveUser}>
              {editing ? "Salvar alterações" : "Criar usuário"}
            </Button>
            {editing && (
              <Button variant="ghost" onClick={reset}>
                Cancelar
              </Button>
            )}
          </div>
          {message && <div className="text-sm text-muted mt-2">{message}</div>}
        </Section>
      </Card>
      <Card>
        <Section title="Usuários">
          {users.map((u) => (
            <div
              key={u.id}
              className="border-b border-border py-2 flex justify-between gap-3"
            >
              <div>
                <b>{u.name || u.email}</b>
                <br />
                <span className="text-sm text-muted">
                  {u.email} · {u.role} · {u.profile} ·{" "}
                  {u.active ? "ativo" : "inativo"}
                </span>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => edit(u)}>
                  Editar
                </Button>
                <Button variant="danger" onClick={() => removeUser(u)}>
                  Excluir
                </Button>
              </div>
            </div>
          ))}
        </Section>
      </Card>
    </div>
  );
}
