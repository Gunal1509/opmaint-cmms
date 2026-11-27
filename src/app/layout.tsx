import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/navbar';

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
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col pb-24 md:pb-12">
          {children}
        </main>
      </body>
    </html>
  );
}
