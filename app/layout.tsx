import './globals.css';
import Nav from '@/components/Nav';
export const metadata = { title: 'Restauração Financeira', description: 'Gestão pessoal de superendividamento — Lei 14.181/2021' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body className="bg-bg text-ink"><Nav/><main className="min-h-screen px-4 py-20 lg:py-6 lg:ml-72 lg:px-8"><div className="mx-auto max-w-7xl">{children}</div></main></body></html>;
}
