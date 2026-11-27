import React from 'react';
import { Clock, User, ShieldAlert, CheckCircle, Ban, Play, AlertTriangle, ArrowRight } from 'lucide-react';

interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  fromValue?: Record<string, any> | null;
  toValue?: Record<string, any> | null;
  comment?: string | null;
  createdAt: string | Date;
}

interface AuditTimelineProps {
  logs: AuditLogEntry[];
}

export function AuditTimeline({ logs }: AuditTimelineProps) {
  if (!logs || logs.length === 0) {
    return <div className="text-sm text-slate-500 py-4">No audit events recorded yet.</div>;
  }

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE_DRAFT':
        return { label: 'Draft Created', color: 'bg-slate-800 text-slate-300 border-slate-700' };
      case 'SUBMIT':
        return { label: 'Permit Submitted', color: 'bg-amber-900/60 text-amber-300 border-amber-700' };
      case 'APPROVE':
        return { label: 'Signature Approved', color: 'bg-blue-900/60 text-blue-300 border-blue-700' };
      case 'ALL_APPROVED':
        return { label: 'All Approvals In', color: 'bg-indigo-900/60 text-indigo-300 border-indigo-700' };
      case 'ACTIVATE':
        return { label: 'Work Activated', color: 'bg-emerald-900/60 text-emerald-300 border-emerald-700' };
      case 'SUSPEND':
        return { label: 'Work Suspended', color: 'bg-rose-900/60 text-rose-300 border-rose-700' };
      case 'RESUME':
        return { label: 'Work Resumed', color: 'bg-teal-900/60 text-teal-300 border-teal-700' };
      case 'CLOSE_SUBMITTED':
        return { label: 'Closure Handed Back', color: 'bg-purple-900/60 text-purple-300 border-purple-700' };
      case 'VERIFY_CLOSED':
        return { label: 'Closed & Verified', color: 'bg-emerald-950 text-emerald-400 border-emerald-600' };
      case 'EXPIRE':
        return { label: 'Auto-Expired', color: 'bg-orange-900/60 text-orange-300 border-orange-700' };
      case 'CANCEL':
        return { label: 'Cancelled', color: 'bg-red-900/60 text-red-300 border-red-700' };
      case 'EDIT_FIELDS':
        return { label: 'Scope Amended', color: 'bg-yellow-900/60 text-yellow-300 border-yellow-700' };
      default:
        return { label: action, color: 'bg-slate-800 text-slate-400 border-slate-700' };
    }
  };

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
      {logs.map((entry) => {
        const badge = getActionBadge(entry.action);
        const timestamp = new Date(entry.createdAt).toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        });

        return (
          <div key={entry.id} className="relative group">
            {/* Dot on line */}
            <div className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-slate-600 border-2 border-slate-900 group-hover:bg-emerald-400 transition-colors"></div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 space-y-2 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${badge.color}`}>
                    {badge.label}
                  </span>
                  <span className="text-xs font-semibold text-white flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    {entry.actorName} ({entry.actorRole})
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  {timestamp}
                </div>
              </div>

              {entry.comment && (
                <p className="text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded border border-slate-800/80 italic">
                  "{entry.comment}"
                </p>
              )}

              {/* Status change pill */}
              {entry.fromValue && entry.toValue && (
                <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5 pt-1">
                  <span>State Change:</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                    {entry.fromValue.status || 'ORIGINAL'}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-500" />
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-bold">
                    {entry.toValue.status || 'UPDATED'}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
