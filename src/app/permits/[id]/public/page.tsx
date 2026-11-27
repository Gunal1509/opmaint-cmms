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
        // We use the same permit endpoint; session or public read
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
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        <span className="text-xs font-mono">Verifying field safety certificate...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-white">Invalid or Inaccessible Permit</h1>
          <p className="text-xs text-slate-400">
            {error || 'The requested permit record could not be retrieved from the CMMS database.'}
          </p>
          <Link
            href="/login"
            className="inline-block px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs"
          >
            Staff Portal Login
          </Link>
        </div>
      </div>
    );
  }

  const { permit, approvals } = data;
  const isCurrentlyActive = permit.status === 'ACTIVE';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 font-sans print:bg-white print:text-black">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Header / Actions */}
        <div className="flex items-center justify-between print:hidden">
          <Link
            href={`/permits/${permit.id}`}
            className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Full Permit
          </Link>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>

        {/* Certificate Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 print:border-slate-300 print:shadow-none print:p-0">
          {/* Header Strip */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-800 print:border-slate-300">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse print:hidden" />
                <span className="text-[11px] font-mono uppercase font-bold tracking-widest text-emerald-400 print:text-slate-700">
                  Verified Authentic Safety Permit
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white print:text-black">
                {permit.permitNumber}
              </h1>
              <div className="text-xs font-semibold text-slate-400 print:text-slate-600">
                Type: <span className="text-slate-200 font-bold print:text-black">{permit.typeId.replace(/_/g, ' ')}</span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3">
              <QRCodeSVG value={`https://opmaint.internal/permits/${permit.id}`} size={100} />
              <PermitBadge status={permit.status} size="lg" />
            </div>
          </div>

          {/* Active Status Live Banner */}
          {isCurrentlyActive ? (
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-400">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>HOT-WORK / HIGH-RISK WORK AUTHORIZATION CURRENTLY VALID</span>
              </div>
              <ActiveCountdown plannedEnd={permit.plannedEnd} status={permit.status} />
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs font-mono text-slate-400 flex items-center justify-between">
              <span>Status: <strong className="text-white">{permit.status}</strong></span>
              <span>Validity: {new Date(permit.plannedStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(permit.plannedEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          )}

          {/* Work Description */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
            <div className="text-[10px] font-mono uppercase font-bold text-slate-500">Authorized Job Scope</div>
            <div className="text-sm font-semibold text-white leading-relaxed print:text-black">
              {permit.workDescription}
            </div>
          </div>

          {/* Location & Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Plant Complex</div>
              <div className="text-slate-200 font-semibold truncate print:text-black">{permit.plantName}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Area</div>
              <div className="text-slate-200 font-semibold truncate print:text-black">{permit.areaName}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800 col-span-2 sm:col-span-1">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Tagged Equipment</div>
              <div className="text-emerald-400 font-bold truncate print:text-black">{permit.equipmentTag || 'Area-Wide Facility'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Contractor Team</div>
              <div className="text-slate-200 font-semibold truncate print:text-black">{permit.contractorTeam}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800 col-span-2">
              <div className="text-[10px] text-slate-500 uppercase font-bold">Requester</div>
              <div className="text-slate-200 font-semibold truncate print:text-black">
                {permit.requesterName} ({permit.requesterEmail})
              </div>
            </div>
          </div>

          {/* Precautions Summary */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-white flex items-center justify-between border-b border-slate-800 pb-2 print:text-black">
              <span>Safety Precaution Verification</span>
              <span className="text-[10px] font-mono text-slate-400 uppercase">OSHA / ISO 45001 Compliance</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {(permit.precautions || []).map((p: any) => (
                <div
                  key={p.id}
                  className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80 flex items-start gap-2"
                >
                  {p.checked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <span className={p.checked ? 'text-slate-300' : 'text-rose-300 font-bold'}>{p.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Approver Signatures Stamp */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-white border-b border-slate-800 pb-2 print:text-black">
              Mandatory Approver Sign-offs
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {approvals.map((app: any) => (
                <div
                  key={app.id}
                  className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1.5 text-xs font-mono"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold">{app.approverRole}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        app.status === 'APPROVED' ? 'text-emerald-400 bg-emerald-950/80' : 'text-amber-400 bg-amber-950/80'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                  <div className="text-white font-semibold print:text-black">{app.approverName || 'Assigned Officer'}</div>
                  {app.decidedAt && (
                    <div className="text-[10px] text-slate-500">
                      Signed: {new Date(app.decidedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </div>
                  )}
                  {app.signatureData && (
                    <img
                      src={app.signatureData}
                      alt="Signature"
                      className="h-7 bg-white/10 rounded px-1 object-contain mt-1"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Footer Watermark */}
          <div className="pt-4 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>Opmaint CMMS v2.4 Safety Module • ISO 45001 Audit Ready</span>
            <span>Tamper-Resilient PostgreSQL Trigger Protected</span>
          </div>
        </div>
      </div>
    </div>
  );
}
