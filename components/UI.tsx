'use client';
import { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-card border border-border rounded-2xl p-4 shadow-sm ${className}`}>{children}</div>;
}
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <div className="text-[11px] uppercase tracking-wider font-black text-muted mb-2">{title}</div>
      {children}
    </section>
  );
}
export function Stat({ label, value, color = 'text-ink' }: { label: string; value: string; color?: string }) {
  return (
    <div className="min-w-0 p-2">
      <div className="text-xs text-muted truncate">{label}</div>
      <div className={`text-xl font-black break-words ${color}`}>{value}</div>
    </div>
  );
}
export function Button({
  children, onClick, variant = 'primary', type = 'button', className = '', disabled = false,
}: {
  children: ReactNode; onClick?: () => void | Promise<void>;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'muted';
  type?: 'button' | 'submit'; className?: string; disabled?: boolean;
}) {
  const styles: Record<string,string> = {
    primary:   'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-amber-600 text-white hover:bg-amber-700',
    success:   'bg-emerald-600 text-white hover:bg-emerald-700',
    danger:    'bg-red-600 text-white hover:bg-red-700',
    ghost:     'border border-blue-600 text-blue-700 hover:bg-blue-50',
    muted:     'border border-gray-300 text-gray-600 hover:bg-gray-50',
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick as any}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}>
      {children}
    </button>
  );
}
export function Field({
  label, value, onChange, placeholder, type = 'text', multiline = false,
}: {
  label: string; value: string | number;
  onChange: (v: string) => void; placeholder?: string; type?: string; multiline?: boolean;
}) {
  return (
    <label className="block mb-3">
      <div className="text-xs text-muted mb-1 font-semibold">{label}</div>
      {multiline ? (
        <textarea value={value as any} placeholder={placeholder} rows={3}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-600" />
      ) : (
        <input type={type} value={value as any} placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-600" />
      )}
    </label>
  );
}
export function SelectField({ label, value, onChange, children }: { label: string; value: string | number; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label className="block mb-3">
      <div className="text-xs text-muted mb-1 font-semibold">{label}</div>
      <select value={value as any} onChange={(e) => onChange(e.target.value)} className="w-full bg-bg border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-600">
        {children}
      </select>
    </label>
  );
}
export function Modal({ title, children, onClose, footer }: { title: string; children: ReactNode; onClose: () => void; footer?: ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onMouseDown={onClose}>
      <div className="bg-card rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onMouseDown={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-border flex items-center justify-between sticky top-0 bg-card z-10">
          <h2 className="text-lg font-black">{title}</h2>
          <button onClick={onClose} className="rounded-full px-2 py-1 text-muted hover:bg-bg">✕</button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="p-5 border-t border-border bg-bg/60 flex flex-wrap gap-2 justify-end">{footer}</div>}
      </div>
    </div>
  );
}
export function ConfirmModal({ open, title, message, confirmLabel = 'Confirmar', danger = false, onCancel, onConfirm }: { open: boolean; title: string; message: string; confirmLabel?: string; danger?: boolean; onCancel: () => void; onConfirm: () => void | Promise<void> }) {
  if (!open) return null;
  return (
    <Modal title={title} onClose={onCancel} footer={<><Button variant="muted" onClick={onCancel}>Cancelar</Button><Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="text-sm text-muted leading-relaxed">{message}</p>
    </Modal>
  );
}
export function ProgressBar({
  value, max, color = 'bg-emerald-600', height = 'h-2', label,
}: { value: number; max: number; color?: string; height?: string; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div>
      {label && (
        <div className="flex justify-between gap-2 text-xs text-muted mb-1">
          <span>{label}</span>
          <span>{pct.toFixed(0)}%</span>
        </div>
      )}
      <div className={`w-full bg-border rounded-full ${height} overflow-hidden`}>
        <div className={`${height} ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
