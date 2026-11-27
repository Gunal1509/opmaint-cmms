'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  HardHat,
  Factory,
  Shield,
  UserCog,
  ArrowRight,
  Loader2,
  KeyRound,
  CheckCircle2,
  Lock,
  Radio,
} from 'lucide-react';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { SafetyShield3D } from '@/components/3d/safety-shield-3d';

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
      {/* Top Floating Color & Theme Selector Bar */}
      <div className="max-w-5xl w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
        <div className="flex items-center gap-2 px-3 py-1 text-xs font-mono text-slate-300">
          <Radio className="w-3.5 h-3.5 text-purple-400" />
          <span>INDUSTRIAL PTW GATEWAY</span>
        </div>
        <ThemeSwitcher variant="inline" />
      </div>

      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Side: 3D Visual Hero & Brand Identity (lg:col-span-7) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-xl relative">
          <div>
            {/* Header Brand */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-700 flex items-center justify-center text-white font-black text-2xl shadow-md">
                  OP
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    OPMAINT CMMS
                  </h1>
                  <p className="text-xs text-purple-400 font-mono font-bold tracking-wider uppercase">
                    Industrial Permit to Work (PTW)
                  </p>
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>SYSTEM ONLINE</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Petrochemical-grade digital authorization portal with spatial SIMOPS conflict detection,
              atmospheric multi-gas testing telemetry, and cryptographic sign-off trails.
            </p>

            {/* 3D Interactive Safety Shield WebGL Canvas */}
            <div className="relative mb-6 rounded-2xl bg-slate-950 border border-slate-800 p-3 shadow-sm flex flex-col items-center">
              <div className="w-full flex items-center justify-between px-2 pb-1 text-xs font-mono text-slate-300">
                <span>3D SAFETY SHIELD TWIN</span>
                <span className="text-purple-400 font-bold">HOVER / TILT INTERACTIVE</span>
              </div>
              <div className="w-full h-44 sm:h-52 flex items-center justify-center">
                <SafetyShield3D className="w-full h-full" />
              </div>
              <div className="w-full flex items-center justify-center gap-4 pt-1.5 text-xs font-mono text-slate-400 border-t border-slate-800">
                <span>ISO 45001 EHS</span>
                <span>•</span>
                <span>OSHA 1910.119 PSM</span>
                <span>•</span>
                <span>NFPA 51B HOT WORK</span>
              </div>
            </div>

            {/* 1-Click Demo Reviewer Personas */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                <span>1-Click Verified Personas</span>
                <span className="text-xs text-purple-400">Instant Role Switch</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Persona 1: Requester */}
                <button
                  onClick={() => handleQuickLogin('REQUESTER', 'requester@opmaint.com')}
                  disabled={loading}
                  className="text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-blue-950 border border-blue-700 flex items-center justify-center text-blue-400 shrink-0">
                      <HardHat className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors">
                        Karthik S.
                      </div>
                      <div className="text-xs text-slate-300">Technician Lead</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-700">
                    REQUESTER
                  </span>
                </button>

                {/* Persona 2: Area Owner */}
                <button
                  onClick={() => handleQuickLogin('AREA_OWNER', 'areaowner@opmaint.com')}
                  disabled={loading}
                  className="text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-400 shrink-0">
                      <Factory className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                        Senthil N.
                      </div>
                      <div className="text-xs text-slate-300">Area Owner</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700">
                    AREA_OWNER
                  </span>
                </button>

                {/* Persona 3: Safety Officer */}
                <button
                  onClick={() => handleQuickLogin('SAFETY_OFFICER', 'safety@opmaint.com')}
                  disabled={loading}
                  className="text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400 shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                        Priya Sharma
                      </div>
                      <div className="text-xs text-slate-300">Safety Officer</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                    SAFETY
                  </span>
                </button>

                {/* Persona 4: Admin */}
                <button
                  onClick={() => handleQuickLogin('ADMIN', 'admin@opmaint.com')}
                  disabled={loading}
                  className="text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500 hover:bg-slate-800/60 transition-all group flex items-center justify-between shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-purple-950 border border-purple-700 flex items-center justify-center text-purple-400 shrink-0">
                      <UserCog className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">
                        Anand Varma
                      </div>
                      <div className="text-xs text-slate-300">Operations Dir.</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-700">
                    ADMIN
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-xs text-slate-300 flex items-center justify-between font-mono">
            <span>Demo Credential: Password123!</span>
            <span className="text-emerald-400 font-bold">SQL Database Ready</span>
          </div>
        </div>

        {/* Right Side: Manual Credentials Form (lg:col-span-5) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col justify-center shadow-xl">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-purple-400" />
              <span>Manual Sign In</span>
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Authenticate using your plant employee ID or registered corporate email.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleStandardLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold font-mono text-slate-200 block mb-1.5 uppercase">
                Corporate Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="requester@opmaint.com"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs font-bold font-mono text-slate-200 block mb-1.5 uppercase">
                Security Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all mt-4 active:scale-98"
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

          <div className="mt-8 pt-4 border-t border-slate-800 text-xs text-slate-400 text-center font-mono space-y-1">
            <div>Encrypted TLS 1.3 Transmission</div>
            <div>Central Control Room (CCR) Access Logged</div>
          </div>
        </div>
      </div>
    </div>
  );
}
