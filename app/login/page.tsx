"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";
import { useStore } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const setUser = useStore((s) => s.setUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function login() {
    setLoading(true);
    try {
      const r = await api.login(email.trim().toLowerCase(), password);
      setToken(r.token);
      setUser(r.user);
      router.replace("/");
    } catch (e: any) {
      alert("Erro no login: " + (e?.message || "falha"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="bg-card border border-border rounded-lg p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold text-ink mb-2 text-center">
          Restauração Financeira
        </h1>
        <p className="text-sm text-muted mb-6 text-center">
          Login próprio estabilizado, sem Google OAuth.
        </p>
        <label className="text-xs text-muted">E-mail</label>
        <input
          className="w-full border border-border rounded p-2 mb-3"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label className="text-xs text-muted">Senha</label>
        <input
          className="w-full border border-border rounded p-2 mb-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          disabled={loading}
          onClick={login}
          className="w-full bg-info text-white rounded p-2 font-bold"
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </div>
    </div>
  );
}
