import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/navbar';
import { ThemeProvider } from '@/components/theme/theme-context';

export const metadata: Metadata = {
  title: 'Opmaint CMMS — Permit to Work (PTW)',
  description: 'Industrial Safety-Critical Permit to Work System for Manufacturing Plants',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" data-theme="amethyst">
      <body className="min-h-screen bg-slate-950 text-slate-100 flex flex-col transition-colors">
        <ThemeProvider>
          <Navbar />
          <main className="flex-1 flex flex-col pb-24 md:pb-12">
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
