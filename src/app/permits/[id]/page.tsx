'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building,
  MapPin,
  Calendar,
  Users,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Loader2,
  RefreshCw,
  QrCode,
  ExternalLink,
  Printer,
  X,
} from 'lucide-react';
import { PermitBadge } from '@/components/permits/permit-badge';
import { ActiveCountdown } from '@/components/permits/active-countdown';
import { AuditTimeline } from '@/components/permits/audit-timeline';
import { ActionBar } from '@/components/permits/action-bar';
import { QRCodeSVG } from '@/components/permits/qr-code';
import { PermitTypeDefinition } from '@/lib/permits/types';

export default function PermitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  const fetchPermit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/permits/${id}`);
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to load permit');
      }
      setData(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermit();
  }, [id]);

  if (loading && !data) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        <span className="text-xs font-mono">Loading safety authorization records...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-white">Unable to Load Permit</h2>
        <p className="text-xs text-slate-400">{error || 'Permit not found'}</p>
        <Link
          href="/dashboard"
          className="inline-block px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const { permit, approvals, auditLogs } = data;
  const typeDef: PermitTypeDefinition | undefined = permit.typeDefinition;
  const conflict = permit.conflictInfo;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6 pb-28">
      {/* Top Breadcrumb & Utilities Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowQrModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <QrCode className="w-3.5 h-3.5 text-emerald-400" /> Plant QR Code
          </button>
          <Link
            href={`/permits/${permit.id}/public`}
            target="_blank"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-400" /> Public Inspection View
          </Link>
          <button
            onClick={fetchPermit}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            title="Refresh Permit"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SIMOPS Safety Hazard Alert (Hot Work vs Confined Space in same area) */}
      {conflict?.hasConflict && (
        <div className="p-4 rounded-xl bg-amber-950/80 border-2 border-amber-600 text-amber-200 shadow-xl space-y-2 animate-pulse">
          <div className="flex items-center gap-2 font-black text-sm uppercase tracking-wider text-amber-300">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Simultaneous Operations (SIMOPS) Hazard Detected</span>
          </div>
          <p className="text-xs leading-relaxed text-amber-100 font-medium">
            {conflict.message}
          </p>
          <div className="text-[11px] font-mono text-amber-300/90 pt-1">
            Overlapping Permit: <strong>{conflict.conflictingPermit?.permitNumber}</strong> ({conflict.conflictingPermit?.status}) •
            Job: {conflict.conflictingPermit?.workDescription}
          </div>
        </div>
      )}

      {/* Main Permit Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xl sm:text-2xl font-black text-white tracking-tight">
                {permit.permitNumber}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono font-bold border border-slate-700">
                {permit.typeId.replace(/_/g, ' ')}
              </span>
            </div>
            <p className="text-xs text-slate-400">Created by {permit.requesterName} ({permit.requesterEmail})</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ActiveCountdown plannedEnd={permit.plannedEnd} status={permit.status} />
            <PermitBadge status={permit.status} size="lg" />
          </div>
        </div>

        {/* Work Description Callout */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="text-[11px] font-mono uppercase font-bold text-slate-400 mb-1">
            Authorized Work Description
          </div>
          <div className="text-sm font-semibold text-white leading-relaxed">
            {permit.workDescription}
          </div>
        </div>

        {/* Reason Banners for Suspension, Rejection, or Cancellation */}
        {permit.suspensionReason && (
          <div className="p-3.5 rounded-lg bg-rose-950/70 border border-rose-700 text-rose-300 text-xs font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider block">Stop-Work Order Issued:</span>
              {permit.suspensionReason}
            </div>
          </div>
        )}

        {permit.rejectionReason && (
          <div className="p-3.5 rounded-lg bg-red-950/70 border border-red-800 text-red-300 text-xs font-semibold flex items-start gap-2">
            <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider block">Safety Rejection:</span>
              {permit.rejectionReason}
            </div>
          </div>
        )}

        {permit.completionNotes && (
          <div className="p-3.5 rounded-lg bg-purple-950/70 border border-purple-700 text-purple-300 text-xs font-semibold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold uppercase tracking-wider block">Technician Handback Notes:</span>
              {permit.completionNotes}
            </div>
          </div>
        )}

        {/* Location & Time Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 text-xs font-mono">
          <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <div className="text-slate-500 text-[10px] uppercase font-bold">Plant Complex</div>
            <div className="text-slate-200 font-semibold truncate">{permit.plantName}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <div className="text-slate-500 text-[10px] uppercase font-bold">Plant Area</div>
            <div className="text-slate-200 font-semibold truncate">{permit.areaName}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <div className="text-slate-500 text-[10px] uppercase font-bold">Equipment Asset</div>
            <div className="text-emerald-400 font-bold truncate">
              {permit.equipmentTag || 'Area-Wide Facility'}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <div className="text-slate-500 text-[10px] uppercase font-bold">Contractor Team</div>
            <div className="text-slate-200 font-semibold truncate">{permit.contractorTeam}</div>
          </div>
        </div>

        {/* Time Window Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-xs text-slate-400 font-mono">
          <div>
            <span className="text-slate-500">Planned Start:</span>{' '}
            <span className="text-slate-300 font-semibold">
              {new Date(permit.plannedStart).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Planned End:</span>{' '}
            <span className="text-slate-300 font-semibold">
              {new Date(permit.plannedEnd).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          </div>
          {permit.extensionCount > 0 && (
            <div className="text-amber-400 font-bold">
              Extensions Applied: {permit.extensionCount} / 2
            </div>
          )}
        </div>
      </div>

      {/* Grid: Type Parameters & Approvals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Type-Specific Dynamic Fields */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>{typeDef?.name || 'Technical Parameters'}</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400 uppercase">Validated Data</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {Object.entries(permit.typeData || {}).map(([key, val]) => {
              const fieldDef = typeDef?.fields.find((f) => f.key === key);
              const label = fieldDef?.label || key.replace(/_/g, ' ');

              return (
                <div
                  key={key}
                  className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-800/80"
                >
                  <span className="text-slate-400">{label}:</span>
                  <span className="font-mono font-bold text-slate-200">
                    {typeof val === 'boolean'
                      ? val ? 'YES (VERIFIED)' : 'NO'
                      : typeof val === 'object' && val !== null
                      ? JSON.stringify(val)
                      : String(val)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 2: Approvals Trail */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              <span>Mandatory Safety Approvals Trail</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400 uppercase">Multi-Role Sign-off</span>
          </div>

          <div className="space-y-3">
            {approvals.map((app: any) => (
              <div
                key={app.id}
                className="p-3.5 rounded-lg bg-slate-950/80 border border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                      {app.approverRole}
                    </span>
                    <span className="text-xs font-bold text-white">{app.approverName || 'Assigned Officer'}</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                      app.status === 'APPROVED'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : app.status === 'REJECTED'
                        ? 'bg-rose-950 text-rose-400 border border-rose-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                {app.decisionComment && (
                  <p className="text-xs text-slate-300 italic pl-1">"{app.decisionComment}"</p>
                )}

                {app.decidedAt && (
                  <div className="text-[10px] text-slate-500 font-mono pl-1">
                    Signed at: {new Date(app.decidedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </div>
                )}

                {app.signatureData && (
                  <div className="pt-2 border-t border-slate-800/80 flex items-center gap-3">
                    <span className="text-[10px] text-slate-500 font-mono">Digital Signature:</span>
                    <img
                      src={app.signatureData}
                      alt="Signature"
                      className="h-8 max-w-[140px] bg-slate-900 border border-slate-800 rounded px-1.5 object-contain"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Card 3: Precautions Checklist */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">Precautions & Controls Checklist</h3>
          <span className="text-[10px] font-mono text-slate-400 uppercase">Safety Compliance</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(permit.precautions || []).map((p: any) => (
            <div
              key={p.id}
              className={`p-3 rounded-lg border flex items-start gap-3 ${
                p.checked
                  ? 'bg-slate-950/60 border-slate-800 text-slate-200'
                  : 'bg-rose-950/20 border-rose-900/60 text-rose-300'
              }`}
            >
              {p.checked ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span className="text-xs leading-normal">{p.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Card 4: Human-Readable Safety Audit Narrative */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">Immutable Safety Audit Log Timeline</h3>
          <span className="text-[10px] font-mono text-slate-400 uppercase">Trigger Protected</span>
        </div>
        <AuditTimeline logs={auditLogs} />
      </div>

      {/* QR Code Modal for Plant Walk-Around Scanning */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-6 space-y-5 text-center shadow-2xl relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Plant Walk-Around QR Code</h3>
              <p className="text-xs text-slate-400">Scan at physical barrier or tagged asset for live status</p>
            </div>
            <div className="flex justify-center p-3 bg-slate-950 rounded-xl border border-slate-800">
              <QRCodeSVG value={`https://opmaint.internal/permits/${permit.id}`} size={180} />
            </div>
            <div className="text-xs font-mono text-emerald-400 font-bold">
              {permit.permitNumber}
            </div>
            <div className="flex items-center justify-center gap-2 pt-2 border-t border-slate-800">
              <Link
                href={`/permits/${permit.id}/public`}
                target="_blank"
                className="text-xs text-blue-400 hover:underline flex items-center gap-1 font-semibold"
              >
                Open Full Printable Certificate <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile-First Sticky Action Bar */}
      <ActionBar
        permitId={permit.id}
        permitNumber={permit.permitNumber}
        availableActions={permit.availableActions || []}
        onActionComplete={fetchPermit}
      />
    </div>
  );
}
