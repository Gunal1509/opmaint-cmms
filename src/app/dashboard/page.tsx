'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Flame,
  Box,
  ArrowUpRight,
  Zap,
  Clock,
  AlertTriangle,
  Play,
  CheckCircle2,
  Filter,
  Search,
  ChevronRight,
  ShieldAlert,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { PermitBadge } from '@/components/permits/permit-badge';
import { ActiveCountdown } from '@/components/permits/active-countdown';

interface PermitItem {
  id: string;
  permitNumber: string;
  typeId: string;
  status: string;
  workDescription: string;
  contractorTeam: string;
  plantName: string;
  areaName: string;
  equipmentTag: string | null;
  plannedStart: string;
  plannedEnd: string;
  expiringSoon: boolean;
  availableActions: string[];
  requesterName: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [permits, setPermits] = useState<PermitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [pendingOnly, setPendingOnly] = useState(false);
  const [mineOnly, setMineOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchPermits = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (typeFilter !== 'ALL') params.set('type_id', typeFilter);
      if (pendingOnly) params.set('pending_my_approval', 'true');
      if (mineOnly) params.set('mine', 'true');

      const res = await fetch(`/api/permits?${params.toString()}`);
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (data?.data?.permits) {
        setPermits(data.data.permits);
      }
    } catch (err) {
      console.error('Failed to load permits:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermits();
  }, [statusFilter, typeFilter, pendingOnly, mineOnly]);

  const activePermits = permits.filter((p) => p.status === 'ACTIVE');
  const expiringSoonPermits = permits.filter((p) => p.expiringSoon);

  const filteredPermits = permits.filter((p) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.permitNumber.toLowerCase().includes(q) ||
      p.workDescription.toLowerCase().includes(q) ||
      p.contractorTeam.toLowerCase().includes(q) ||
      (p.equipmentTag && p.equipmentTag.toLowerCase().includes(q))
    );
  });

  const getTypeIcon = (typeId: string) => {
    switch (typeId) {
      case 'HOT_WORK':
        return <Flame className="w-4 h-4 text-orange-400" />;
      case 'CONFINED_SPACE':
        return <Box className="w-4 h-4 text-amber-400" />;
      case 'WORKING_AT_HEIGHT':
        return <ArrowUpRight className="w-4 h-4 text-blue-400" />;
      case 'ELECTRICAL_ISOLATION':
        return <Zap className="w-4 h-4 text-yellow-400" />;
      default:
        return <ShieldAlert className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* 1. Header with Stats & Live Alerts */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
            <span>Plant Safety Control Dashboard</span>
            <button
              onClick={fetchPermits}
              title="Refresh permits"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time shop-floor safety authorization telemetry and permit lifecycle monitor.
          </p>
        </div>

        {/* Live Counters */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-950/60 border border-emerald-800 flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <div>
              <div className="text-[10px] text-emerald-400 font-bold uppercase font-mono tracking-wider">
                Active Live
              </div>
              <div className="text-lg font-black text-white font-mono leading-none">
                {activePermits.length}
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-amber-950/60 border border-amber-800 flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-400 animate-spin-slow" />
            <div>
              <div className="text-[10px] text-amber-400 font-bold uppercase font-mono tracking-wider">
                Expiring &lt;2h
              </div>
              <div className="text-lg font-black text-white font-mono leading-none">
                {expiringSoonPermits.length}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Prominent Live Alerts (Spec Requirement) */}
      {expiringSoonPermits.length > 0 && (
        <div className="bg-amber-950/40 border border-amber-600/70 rounded-xl p-4 shadow-lg shadow-amber-950/20">
          <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wide mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>CRITICAL SHIFT ALERT — {expiringSoonPermits.length} PERMIT(S) EXPIRING WITHIN 2 HOURS</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {expiringSoonPermits.map((p) => (
              <Link
                key={p.id}
                href={`/permits/${p.id}`}
                className="bg-slate-900/90 border border-amber-800/80 hover:border-amber-500 p-3.5 rounded-lg flex items-center justify-between group transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-white group-hover:text-amber-300">
                      {p.permitNumber}
                    </span>
                    <span className="text-[10px] text-slate-400">· {p.equipmentTag || p.areaName}</span>
                  </div>
                  <div className="text-xs text-slate-300 line-clamp-1">{p.workDescription}</div>
                </div>
                <ActiveCountdown plannedEnd={p.plannedEnd} status={p.status} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 3. Filter Bar */}
      <div className="space-y-4">
        {/* Search & Selects */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tag, permit #, or contractor..."
              className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">ACTIVE Work</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved (Ready)</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DRAFT">Drafts</option>
              <option value="CLOSED">Closed</option>
              <option value="CLOSED_VERIFIED">Closed & Verified</option>
              <option value="EXPIRED">Expired</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full py-2 px-3 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Types</option>
              <option value="HOT_WORK">Hot Work</option>
              <option value="CONFINED_SPACE">Confined Space</option>
              <option value="WORKING_AT_HEIGHT">Working at Height</option>
              <option value="ELECTRICAL_ISOLATION">Electrical / LOTO</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPendingOnly(!pendingOnly)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                pendingOnly
                  ? 'bg-amber-600 text-white border-amber-500'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              My Approvals
            </button>
            <button
              onClick={() => setMineOnly(!mineOnly)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                mineOnly
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              My Permits
            </button>
          </div>
        </div>
      </div>

      {/* 4. Permits List Cards */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            <span className="text-xs font-mono">Loading plant permits...</span>
          </div>
        ) : filteredPermits.length === 0 ? (
          <div className="p-12 text-center text-slate-500 bg-slate-900/60 rounded-xl border border-slate-800">
            <ShieldAlert className="w-10 h-10 mx-auto text-slate-600 mb-2" />
            <div className="font-semibold text-white">No permits match the active filters</div>
            <div className="text-xs text-slate-400 mt-1">Try resetting search query or selecting "All Statuses".</div>
          </div>
        ) : (
          filteredPermits.map((permit) => (
            <Link
              key={permit.id}
              href={`/permits/${permit.id}`}
              className="block bg-slate-900/90 border border-slate-800 hover:border-slate-600 rounded-xl p-4 sm:p-5 transition-all shadow-sm hover:shadow-md group"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
                    {permit.permitNumber}
                  </span>
                  <div className="flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {getTypeIcon(permit.typeId)}
                    <span className="font-medium">{permit.typeId.replace(/_/g, ' ')}</span>
                  </div>
                  <PermitBadge status={permit.status as any} size="sm" />
                </div>

                <div className="flex items-center gap-3">
                  <ActiveCountdown plannedEnd={permit.plannedEnd} status={permit.status} />
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-white transition-colors" />
                </div>
              </div>

              <div className="text-sm font-medium text-slate-200 mb-3">
                {permit.workDescription}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 font-mono pt-2 border-t border-slate-800/80">
                <div>
                  <span className="text-slate-500">Location:</span> {permit.areaName}
                </div>
                {permit.equipmentTag && (
                  <div>
                    <span className="text-slate-500">Asset:</span>{' '}
                    <span className="text-emerald-400 font-bold">{permit.equipmentTag}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-500">Team:</span> {permit.contractorTeam}
                </div>
                <div>
                  <span className="text-slate-500">Requester:</span> {permit.requesterName}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
