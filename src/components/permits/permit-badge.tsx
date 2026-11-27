import React from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  Play,
  AlertTriangle,
  XCircle,
  Archive,
  Ban,
  ShieldCheck,
} from 'lucide-react';
import { PermitStatus } from '@/lib/permits/types';

interface PermitBadgeProps {
  status: PermitStatus;
  size?: 'sm' | 'md' | 'lg';
}

export function PermitBadge({ status, size = 'md' }: PermitBadgeProps) {
  const configs: Record<
    PermitStatus,
    { label: string; icon: React.ComponentType<{ className?: string }>; bg: string; text: string; border: string; pulse?: boolean }
  > = {
    DRAFT: {
      label: 'DRAFT',
      icon: FileText,
      bg: 'bg-slate-800',
      text: 'text-slate-300',
      border: 'border-slate-700',
    },
    PENDING_APPROVAL: {
      label: 'PENDING APPROVAL',
      icon: Clock,
      bg: 'bg-amber-950/80',
      text: 'text-amber-400',
      border: 'border-amber-700',
    },
    APPROVED: {
      label: 'APPROVED (READY)',
      icon: CheckCircle2,
      bg: 'bg-blue-950/80',
      text: 'text-blue-400',
      border: 'border-blue-700',
    },
    ACTIVE: {
      label: 'ACTIVE WORK IN PROGRESS',
      icon: Play,
      bg: 'bg-emerald-950',
      text: 'text-emerald-300',
      border: 'border-emerald-600',
      pulse: true,
    },
    SUSPENDED: {
      label: 'SUSPENDED (STOP-WORK)',
      icon: AlertTriangle,
      bg: 'bg-rose-950',
      text: 'text-rose-300',
      border: 'border-rose-600',
      pulse: true,
    },
    EXPIRED: {
      label: 'EXPIRED',
      icon: XCircle,
      bg: 'bg-orange-950/80',
      text: 'text-orange-400',
      border: 'border-orange-800',
    },
    REJECTED: {
      label: 'REJECTED',
      icon: XCircle,
      bg: 'bg-red-950',
      text: 'text-red-400',
      border: 'border-red-800',
    },
    CLOSED: {
      label: 'CLOSED (PENDING VERIFY)',
      icon: Archive,
      bg: 'bg-slate-900',
      text: 'text-slate-300',
      border: 'border-slate-700',
    },
    CLOSED_VERIFIED: {
      label: 'CLOSED & VERIFIED',
      icon: ShieldCheck,
      bg: 'bg-teal-950/80',
      text: 'text-teal-300',
      border: 'border-teal-700',
    },
    CANCELLED: {
      label: 'CANCELLED',
      icon: Ban,
      bg: 'bg-slate-900/60',
      text: 'text-slate-500',
      border: 'border-slate-800',
    },
  };

  const config = configs[status] || configs.DRAFT;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  }[size];

  return (
    <span
      className={`inline-flex items-center font-bold tracking-wide uppercase rounded-md border font-mono ${config.bg} ${config.text} ${config.border} ${sizeClasses}`}
    >
      {config.pulse && (
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status === 'ACTIVE' ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
        </span>
      )}
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
      <span>{config.label}</span>
    </span>
  );
}
