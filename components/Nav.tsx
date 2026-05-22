'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, ReactNode, useState } from 'react';
import { useStore } from '@/lib/store';
import { getToken } from '@/lib/api';
import { startAutoSync, stopAutoSync, syncNow, getLastSync } from '@/lib/sync';
import { ConfirmModal } from './UI';

type NavItem = { href: string; label: string; icon: ReactNode; implemented?: boolean };
type NavGroup = { title: string; items: NavItem[] };
const I=(s:string)=><span className="w-5 text-center">{s}</span>;
const GROUPS: NavGroup[] = [
  { title: 'Principal', items: [
    { href: '/', label: 'Painel', icon: I('▣'), implemented: true },
    { href: '/renda', label: 'Renda', icon: I('◉'), implemented: true },
  ]},
  { title: 'Financeiro', items: [
    { href: '/dividas', label: 'Dívidas', icon: I('▤'), implemented: true },
    { href: '/mes-a-mes', label: 'Mês a Mês', icon: I('◷'), implemented: true },
    { href: '/pagamentos', label: 'Pagamentos', icon: I('✓'), implemented: true },
    { href: '/gastos', label: 'Gastos', icon: I('◍'), implemented: true },
    { href: '/contas', label: 'Contas', icon: I('▥'), implemented: true },
  ]},
  { title: 'Acordos', items: [
    { href: '/negociacoes', label: 'Negociações', icon: I('↔'), implemented: true },
    { href: '/acordos', label: 'Acordos', icon: I('□'), implemented: true },
    { href: '/judicial', label: 'Judicial', icon: I('§'), implemented: true },
  ]},
  { title: 'Relatórios', items: [
    { href: '/irpf', label: 'IRPF', icon: I('▧'), implemented: true },
    { href: '/exportar', label: 'Exportar', icon: I('⇩'), implemented: true },
  ]},
  { title: 'Sistema', items: [
    { href: '/usuarios', label: 'Usuários', icon: I('◌'), implemented: true },
    { href: '/configuracoes', label: 'Configurações', icon: I('⚙'), implemented: true },
  ]},
];
function NavLink({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  const path = usePathname(); const active = path === item.href; const disabled = item.implemented === false;
  if (disabled) return <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-gray-400 cursor-not-allowed"><div className="flex items-center gap-3"><span className="text-gray-300">{item.icon}</span><span>{item.label}</span></div><span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">Em breve</span></div>;
  return <Link href={item.href} onClick={onClick} className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${active ? 'bg-blue-600 text-white font-black shadow-sm' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'}`}><span className={active ? 'text-white' : 'text-gray-500'}>{item.icon}</span><span>{item.label}</span></Link>;
}
function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter(); const { user, loadAll, logout } = useStore();
  const [confirmSync, setConfirmSync] = useState(false); const [confirmLogout, setConfirmLogout] = useState(false); const [busy, setBusy] = useState(false); const [last, setLast] = useState<string | null>(null);
  useEffect(() => setLast(getLastSync()), []);
  async function doSync(){ setBusy(true); try { await syncNow(); await loadAll(); setLast(getLastSync()); } finally { setBusy(false); setConfirmSync(false); } }
  function doLogout(){ stopAutoSync(); logout(); router.replace('/login'); }
  return <aside className="h-full bg-white border-r border-gray-200 flex flex-col">
    <div className="px-5 py-5 border-b border-gray-200"><div className="text-lg font-black text-gray-900 leading-tight">Restauração</div><div className="text-xs text-gray-500 mt-1">Controle financeiro</div></div>
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">{GROUPS.map(g=><div key={g.title}><div className="px-3 mb-2 text-[11px] uppercase tracking-wider font-black text-gray-400">{g.title}</div><div className="space-y-1">{g.items.map(i=><NavLink key={i.href} item={i} onClick={onNavigate}/>)}</div></div>)}</nav>
    <div className="border-t border-gray-200 p-3"><div className="mb-3 px-2"><div className="text-[11px] uppercase tracking-wider text-gray-400 font-black">Usuário</div><div className="text-xs text-gray-600 truncate mt-1">{user?.email || 'Conectado'}</div>{last && <div className="text-[11px] text-gray-400 mt-1">Sync: {new Date(last).toLocaleString('pt-BR')}</div>}</div><div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={()=>setConfirmSync(true)} className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60">↻ {busy?'...':'Sync'}</button><button onClick={()=>setConfirmLogout(true)} className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-bold bg-red-600 text-white hover:bg-red-700">↩ Sair</button></div></div>
    <ConfirmModal open={confirmSync} title="Sincronizar dados" message="Enviar e buscar alterações agora?" confirmLabel="Sincronizar" onCancel={()=>setConfirmSync(false)} onConfirm={doSync}/>
    <ConfirmModal open={confirmLogout} title="Sair do sistema" message="Deseja encerrar a sessão atual?" confirmLabel="Sair" danger onCancel={()=>setConfirmLogout(false)} onConfirm={doLogout}/>
  </aside>;
}
export default function Nav(){ const path=usePathname(); const router=useRouter(); const { loaded, loadAll } = useStore(); const [open,setOpen]=useState(false);
  useEffect(()=>{ if(path==='/login'||path==='/onboarding'){ stopAutoSync(); return;} if(!getToken()){ router.replace('/login'); return;} if(!loaded){ loadAll().then(()=>startAutoSync()).catch(()=>router.replace('/login')); }},[path,loaded,loadAll,router]);
  if(path==='/login'||path==='/onboarding') return null;
  return <><button onClick={()=>setOpen(true)} className="fixed left-4 top-4 z-40 lg:hidden rounded-xl bg-white border border-gray-200 shadow px-3 py-2">☰</button><div className="hidden lg:block fixed left-0 top-0 h-screen w-72 z-30"><Sidebar/></div>{open&&<div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={()=>setOpen(false)}/><div className="absolute left-0 top-0 h-full w-[86vw] max-w-80 bg-white"><button className="absolute right-3 top-3 p-2 rounded-lg hover:bg-gray-100" onClick={()=>setOpen(false)}>✕</button><Sidebar onNavigate={()=>setOpen(false)}/></div></div>}</>;
}
