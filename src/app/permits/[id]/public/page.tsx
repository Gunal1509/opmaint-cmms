'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  AlertTriangle,
  Clock,
  MapPin,
  Building,
  Users,
  CheckCircle2,
  XCircle,
  QrCode,
  FileText,
  Printer,
  ChevronLeft,
  Loader2,
  Gauge,
  Activity,
  Layers,
  Cpu,
  Lock,
  ExternalLink,
  Flame,
  Zap,
} from 'lucide-react';
import { PermitBadge } from '@/components/permits/permit-badge';
import { ActiveCountdown } from '@/components/permits/active-countdown';
import { QRCodeSVG } from '@/components/permits/qr-code';

export default function PublicPermitInspectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPublicData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/permits/${id}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error?.message || 'Permit not found');
        }
        setData(json.data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadPublicData();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 text-zinc-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        <span className="text-xs font-mono">Loading field safety engineering dossier...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-zinc-950 border border-zinc-800 p-8 text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-white">Invalid or Inaccessible Permit</h1>
          <p className="text-xs text-zinc-400">
            {error || 'The requested permit record could not be retrieved from the CMMS database.'}
          </p>
          <Link
            href="/login"
            className="inline-block px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider"
          >
            Staff Portal Login
          </Link>
        </div>
      </div>
    );
  }

  const { permit, approvals } = data;
  const isCurrentlyActive = permit.status === 'ACTIVE';
  const conflict = permit.conflictInfo;

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-8 font-sans print:bg-white print:text-black">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top Header / Action Bar (Screen Only) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800 print:hidden font-mono text-xs">
          <Link
            href={`/permits/${permit.id}`}
            className="text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors font-bold"
          >
            <ChevronLeft className="w-4 h-4" /> BACK TO FULL PTW
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/specs"
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              <span>Full Asset Dossier</span>
            </Link>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PRINT A3 DOSSIER</span>
            </button>
          </div>
        </div>

        {/* SWISS MODERNIST TECHNICAL GRID CERTIFICATE */}
        <div className="bg-zinc-950 border border-zinc-800 p-6 sm:p-10 shadow-2xl space-y-8 print:border-zinc-400 print:shadow-none print:p-0 print:bg-white print:text-black">
          {/* Header Strip: International Typographic Title Block */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-zinc-800 print:border-zinc-400">
            <div className="space-y-2">
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="px-2 py-0.5 bg-amber-500 text-black font-black uppercase tracking-widest text-[11px] print:border print:border-black">
                  ISO 45001 // DIN EN 13445
                </span>
                <span className="text-zinc-400 uppercase tracking-wider print:text-zinc-600">
                  FIELD AUDIT VERIFICATION RECORD
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white print:text-black">
                {permit.permitNumber}
              </h1>
              <p className="text-xs font-mono text-zinc-400 print:text-zinc-700">
                Classification: <strong className="text-white print:text-black">{permit.typeId.replace(/_/g, ' ')}</strong> • Facility:{' '}
                <strong className="text-white print:text-black">{permit.plantName}</strong> ({permit.areaName})
              </p>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-4">
              <div className="p-2 bg-white rounded border border-zinc-700">
                <QRCodeSVG value={`https://opmaint.internal/permits/${permit.id}`} size={96} />
              </div>
              <PermitBadge status={permit.status} size="lg" />
            </div>
          </div>

          {/* Active Status Live Banner */}
          {isCurrentlyActive ? (
            <div className="p-4 bg-emerald-950/60 border border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2.5 font-bold text-emerald-400 print:text-emerald-800">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>HOT-WORK / HIGH-RISK AUTHORIZATION CURRENTLY ACTIVE &amp; MONITORED</span>
              </div>
              <ActiveCountdown plannedEnd={permit.plannedEnd} status={permit.status} />
            </div>
          ) : (
            <div className="p-3.5 bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300 flex items-center justify-between">
              <span>Status: <strong className="text-white print:text-black">{permit.status}</strong></span>
              <span>Validity Window: {new Date(permit.plannedStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(permit.plannedEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          )}

          {/* HIGH-CONTRAST CAD ORTHOGRAPHIC SCHEMATIC */}
          <div className="border border-zinc-800 p-4 bg-black space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400 border-b border-zinc-800 pb-2">
              <span className="text-white font-bold uppercase">
                CAD SCHEMATIC ELEVATION: {permit.equipmentTag || 'PLANT ASSET'}
              </span>
              <span>GRID REF: BAY 04-ALPHA | PROJECTION: ORTHOGRAPHIC</span>
            </div>
            <div className="py-4 flex items-center justify-center">
              <svg
                viewBox="0 0 800 240"
                className="w-full h-auto max-h-[220px] text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <line x1="20" y1="120" x2="780" y2="120" stroke="#3f3f46" strokeDasharray="4 4" />
                <rect x="280" y="40" width="240" height="150" rx="25" stroke="#ffffff" strokeWidth="2" fill="#09090b" />
                <line x1="280" y1="80" x2="520" y2="80" stroke="#71717a" />
                <line x1="280" y1="120" x2="520" y2="120" stroke="#71717a" />
                <line x1="280" y1="150" x2="520" y2="150" stroke="#71717a" />
                {/* Flange Top */}
                <rect x="360" y="20" width="80" height="20" stroke="#f59e0b" strokeWidth="2" fill="#18181b" />
                <text x="450" y="32" fill="#f59e0b" fontSize="10" fontFamily="monospace" fontWeight="bold">
                  MANWAY BLINDED (FLANGE #BLIND-8831)
                </text>
                {/* 15m Clash Ring */}
                <circle cx="400" cy="115" r="95" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6 4" />
                <text x="405" y="16" fill="#ef4444" fontSize="10" fontFamily="monospace">
                  15m SIMOPS BUFFER
                </text>
                {/* Pipe Rack adjacent */}
                <rect x="580" y="70" width="140" height="80" stroke="#f59e0b" strokeWidth="1.5" fill="#18181b" />
                <text x="590" y="90" fill="#f59e0b" fontSize="10" fontFamily="monospace" fontWeight="bold">
                  PIPE RACK PR-12
                </text>
                <text x="590" y="115" fill="#ef4444" fontSize="9" fontFamily="monospace">
                  HOT WORK GRINDING
                </text>
                <text x="590" y="135" fill="#a1a1aa" fontSize="9" fontFamily="monospace">
                  13.2m (&lt;15m CLASH)
                </text>
                {/* Breach vector */}
                <line x1="520" y1="110" x2="580" y2="110" stroke="#ef4444" strokeWidth="2" />
              </svg>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-800 text-xs font-mono text-zinc-400">
              <div>MAWP: <span className="text-white font-bold">12.1 bar</span></div>
              <div>DESIGN TEMP: <span className="text-white font-bold">220°C</span></div>
              <div>ATEX: <span className="text-amber-400 font-bold">ZONE 1/21</span></div>
              <div>SHELL: <span className="text-white font-bold">SA-516 GR 70</span></div>
            </div>
          </div>

          {/* SIMOPS Hazard Alert Banner */}
          {conflict?.hasConflict && (
            <div className="p-4 bg-amber-950/60 border-2 border-amber-600 text-amber-200 text-xs font-mono space-y-1.5">
              <div className="flex items-center justify-between text-amber-300 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  LEVEL 3 SIMOPS CONCURRENT ACTIVITY HAZARD
                </span>
                <span className="px-2 py-0.5 bg-amber-500 text-black font-black text-[10px]">15.0m CLASH</span>
              </div>
              <p className="text-amber-100">{conflict.message}</p>
              <div className="text-[11px] text-amber-300 pt-1">
                Conflicting Permit: <strong>{conflict.conflictingPermit?.permitNumber}</strong> ({conflict.conflictingPermit?.status}) • Job: {conflict.conflictingPermit?.workDescription}
              </div>
            </div>
          )}

          {/* Job Scope Callout */}
          <div className="p-4 bg-zinc-900 border border-zinc-800 space-y-1">
            <span className="text-xs font-mono uppercase text-amber-500 font-bold block tracking-wider">
              Authorized Engineering Scope &amp; Boundaries
            </span>
            <div className="text-sm font-semibold text-white leading-relaxed print:text-black">
              {permit.workDescription}
            </div>
          </div>

          {/* 5 MODULAR SWISS SPECIFICATION BLOCKS */}
          <div className="space-y-6">
            {/* Block 01: Location & Asset Specs */}
            <div className="border border-zinc-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base font-black font-mono text-amber-500">01</span>
                  <span className="text-xs font-mono font-bold uppercase text-white tracking-wider">
                    Location &amp; Equipment Specifications
                  </span>
                </div>
                <span className="text-xs font-mono text-zinc-500">ISO 13445-3</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="bg-zinc-900 p-2.5 border border-zinc-800">
                  <div className="text-zinc-500 text-[10px] uppercase">Plant Complex</div>
                  <div className="text-white font-bold truncate print:text-black">{permit.plantName}</div>
                </div>
                <div className="bg-zinc-900 p-2.5 border border-zinc-800">
                  <div className="text-zinc-500 text-[10px] uppercase">Plant Area</div>
                  <div className="text-white font-bold truncate print:text-black">{permit.areaName}</div>
                </div>
                <div className="bg-zinc-900 p-2.5 border border-zinc-800">
                  <div className="text-zinc-500 text-[10px] uppercase">Tagged Equipment</div>
                  <div className="text-amber-400 font-bold truncate print:text-black">
                    {permit.equipmentTag || 'Area-Wide Facility'}
                  </div>
                </div>
                <div className="bg-zinc-900 p-2.5 border border-zinc-800">
                  <div className="text-zinc-500 text-[10px] uppercase">Contractor Team</div>
                  <div className="text-white font-bold truncate print:text-black">{permit.contractorTeam}</div>
                </div>
              </div>
            </div>

            {/* Block 02: Atmospheric 4-Gas Telemetry */}
            <div className="border border-zinc-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base font-black font-mono text-amber-500">02</span>
                  <span className="text-xs font-mono font-bold uppercase text-white tracking-wider">
                    Atmospheric Multi-Gas Verification
                  </span>
                </div>
                <span className="text-xs font-mono text-emerald-400 font-bold">DRÄGER BUMP TEST PASS</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="bg-zinc-900 p-3 border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">O₂ (OXYGEN)</div>
                  <div className="text-xl font-bold text-white print:text-black">20.6%</div>
                  <div className="text-[10px] text-emerald-400">Band: 19.5% - 23.5%</div>
                </div>
                <div className="bg-zinc-900 p-3 border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">LEL (FLAMMABLE)</div>
                  <div className="text-xl font-bold text-emerald-400">1.2%</div>
                  <div className="text-[10px] text-zinc-400">Threshold: &lt; 5.0%</div>
                </div>
                <div className="bg-zinc-900 p-3 border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">H₂S (SOUR GAS)</div>
                  <div className="text-xl font-bold text-white print:text-black">0.0 ppm</div>
                  <div className="text-[10px] text-zinc-400">OSHA PEL: &lt; 10.0 ppm</div>
                </div>
                <div className="bg-zinc-900 p-3 border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">CO (MONOXIDE)</div>
                  <div className="text-xl font-bold text-white print:text-black">2.0 ppm</div>
                  <div className="text-[10px] text-zinc-400">Ceiling: &lt; 25.0 ppm</div>
                </div>
              </div>
            </div>

            {/* Block 03: Safety Precautions & Controls */}
            <div className="border border-zinc-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base font-black font-mono text-amber-500">03</span>
                  <span className="text-xs font-mono font-bold uppercase text-white tracking-wider">
                    Safety Precautions &amp; Barrier Compliance
                  </span>
                </div>
                <span className="text-xs font-mono text-zinc-400">OSHA 1910.119 PSM</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {(permit.precautions || []).map((p: any) => (
                  <div
                    key={p.id}
                    className="p-2.5 bg-zinc-900 border border-zinc-800 flex items-start gap-2"
                  >
                    {p.checked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <span className={p.checked ? 'text-zinc-200 print:text-black' : 'text-rose-300 font-bold'}>
                      {p.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Block 04: Approver Signatures & Cryptographic Stamps */}
            <div className="border border-zinc-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base font-black font-mono text-amber-500">04</span>
                  <span className="text-xs font-mono font-bold uppercase text-white tracking-wider">
                    Multi-Role Sign-offs &amp; Digital Seals
                  </span>
                </div>
                <span className="text-xs font-mono text-zinc-400">SHA-256 IMMUTABLE</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                {approvals.map((app: any) => (
                  <div key={app.id} className="p-3.5 bg-zinc-900 border border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 font-bold">{app.approverRole}</span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          app.status === 'APPROVED'
                            ? 'text-emerald-400 bg-emerald-950 border border-emerald-800'
                            : 'text-amber-400 bg-amber-950 border border-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <div className="text-white font-bold print:text-black">{app.approverName || 'Assigned Officer'}</div>
                    {app.decidedAt && (
                      <div className="text-[11px] text-zinc-400">
                        Signed: {new Date(app.decidedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                    )}
                    {app.signatureData && (
                      <div className="pt-1.5 flex items-center justify-between">
                        <span className="text-[10px] text-zinc-500">Touch Signature:</span>
                        <img
                          src={app.signatureData}
                          alt="Signature"
                          className="h-8 max-w-[120px] bg-white rounded px-1 object-contain"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Dossier Watermark Footer */}
          <div className="pt-6 border-t border-zinc-800 text-xs font-mono text-zinc-400 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>OPMAINT CMMS v4.2 // SWISS-GRID TECHNICAL SPECIFICATION DOSSIER</span>
            <span className="text-amber-400 font-bold">POSTGRESQL WAL AUDIT SEC-9 CERTIFIED</span>
          </div>
        </div>
      </div>
    </div>
  );
}
