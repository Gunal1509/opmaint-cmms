'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, HardHat, Factory, Shield, UserCog, ArrowRight, Loader2, KeyRound } from 'lucide-react';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Login failed');
      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (role: string, userEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Quick login failed');
      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 py-8 space-y-6">
      {/* Top Floating Color / Theme Selector Bar */}
      <div className="max-w-4xl w-full flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 shadow-lg">
        <ThemeSwitcher variant="inline" />
      </div>

      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        {/* Left Side: Brand & Quick Demo Logins */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                OP
              </div>
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">OPMAINT CMMS</h1>
                <p className="text-xs text-emerald-400 font-mono font-medium">Permit to Work Module</p>
              </div>
            </div>

            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Safety-critical permit management system for high-risk industrial plants.
              Sign off on dangerous jobs, inspect isolation points, and track live shift timers.
            </p>

            <div className="space-y-3">
              <div className="text-xs font-bold tracking-wider text-slate-300 uppercase font-mono">
                1-Click Demo Reviewer Personas
              </div>

              {/* Persona 1: Requester */}
              <button
                onClick={() => handleQuickLogin('REQUESTER', 'requester@opmaint.com')}
                disabled={loading}
                className="w-full text-left p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-blue-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-950 border border-blue-700 flex items-center justify-center text-blue-400">
                    <HardHat className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-blue-400">
                      Karthik Subramanian
                    </div>
                    <div className="text-xs text-slate-300">Technician / Contractor Supervisor</div>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-blue-900/60 text-blue-300 border border-blue-700">
                  REQUESTER
                </span>
              </button>

              {/* Persona 2: Area Owner */}
              <button
                onClick={() => handleQuickLogin('AREA_OWNER', 'areaowner@opmaint.com')}
                disabled={loading}
                className="w-full text-left p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-amber-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-400">
                    <Factory className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-amber-400">
                      Senthil Nathan
                    </div>
                    <div className="text-xs text-slate-300">Area Owner (Manali Petrochemicals)</div>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-amber-900/60 text-amber-300 border border-amber-700">
                  AREA_OWNER
                </span>
              </button>

              {/* Persona 3: Safety Officer */}
              <button
                onClick={() => handleQuickLogin('SAFETY_OFFICER', 'safety@opmaint.com')}
                disabled={loading}
                className="w-full text-left p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-emerald-400">
                      Priya Sharma
                    </div>
                    <div className="text-xs text-slate-300">Head of Safety & Environmental Lead</div>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700">
                  SAFETY_OFFICER
                </span>
              </button>

              {/* Persona 4: Admin */}
              <button
                onClick={() => handleQuickLogin('ADMIN', 'admin@opmaint.com')}
                disabled={loading}
                className="w-full text-left p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-purple-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-950 border border-purple-700 flex items-center justify-center text-purple-400">
                    <UserCog className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-purple-400">
                      Anand Varma
                    </div>
                    <div className="text-xs text-slate-300">Plant Operations Director</div>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-purple-900/60 text-purple-300 border border-purple-700">
                  ADMIN
                </span>
              </button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between font-mono">
            <span>Password for all: Password123!</span>
            <span>Seed: Ready</span>
          </div>
        </div>

        {/* Right Side: Manual Credentials Form */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-center shadow-xl">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-white">Manual Sign In</h2>
            <p className="text-xs text-slate-400">Sign in with an existing employee email and password.</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-950/80 border border-rose-700 text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleStandardLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Corporate Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. requester@opmaint.com"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all mt-2 active:scale-95"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Authenticate & Enter PTW</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
