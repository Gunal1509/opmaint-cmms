'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { ShieldAlert, PlusCircle, LayoutDashboard, LogOut, UserCheck, FileText, Video } from 'lucide-react';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: 'REQUESTER' | 'AREA_OWNER' | 'SAFETY_OFFICER' | 'ADMIN';
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.data?.user) {
          setUser(data.data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
    router.refresh();
  };

  const roleBadgeColor = {
    REQUESTER: 'bg-blue-900/60 text-blue-300 border-blue-700',
    AREA_OWNER: 'bg-amber-900/60 text-amber-300 border-amber-700',
    SAFETY_OFFICER: 'bg-emerald-900/60 text-emerald-300 border-emerald-700',
    ADMIN: 'bg-purple-900/60 text-purple-300 border-purple-700',
  }[user?.role || 'REQUESTER'];

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-900/30 font-bold text-xl group-hover:opacity-90 transition-all">
              OP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight text-white">OPMAINT</span>
                <span className="text-xs px-1.5 py-0.5 rounded font-mono font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
                  PTW
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium hidden sm:block">Permit to Work Safety System</p>
            </div>
          </Link>
        </div>

        {/* Navigation & Theme Switcher */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Universal Theme Switcher */}
          <ThemeSwitcher variant="dropdown" />

          <Link
            href="/demo"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-bold transition-all border ${
              pathname === '/demo'
                ? 'bg-purple-950 text-purple-300 border-purple-500 shadow-sm shadow-purple-900/40'
                : 'bg-purple-950/40 text-purple-400 border-purple-800/80 hover:bg-purple-900/50 hover:text-purple-200'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span>Demo Video</span>
          </Link>

          {user && (
            <>
              <Link
                href="/dashboard"
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/dashboard'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>

              <Link
                href="/specs"
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  pathname === '/specs'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Swiss Specs</span>
              </Link>

              <Link
                href="/permits/new"
                className="flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold bg-emerald-600 text-white hover:opacity-90 shadow-sm transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>New Permit</span>
              </Link>

              {/* User Persona Pill */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <div className="text-right hidden md:block">
                  <div className="text-xs font-semibold text-white">{user.name}</div>
                  <div className="text-xs text-slate-400 font-mono">{user.email}</div>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded border ${roleBadgeColor}`}>
                  {user.role}
                </span>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {!user && pathname !== '/login' && (
            <Link
              href="/login"
              className="flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold bg-emerald-600 text-white hover:opacity-90 transition-all"
            >
              <UserCheck className="w-4 h-4" />
              <span>Demo Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
