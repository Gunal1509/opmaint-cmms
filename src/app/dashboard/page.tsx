'use client';

import React, { useEffect, useState, useRef } from 'react';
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
  Activity,
  Layers,
  Radar,
  Radio,
  Eye,
  ChevronDown,
  ChevronUp,
  Wind,
  Thermometer,
  ShieldCheck,
  Cpu,
  MapPin,
  Compass,
} from 'lucide-react';
import { PermitBadge } from '@/components/permits/permit-badge';
import { ActiveCountdown } from '@/components/permits/active-countdown';
import {
  PlantDigitalTwin,
  FACILITY_ASSETS,
  PlantEquipmentAsset,
} from '@/components/3d/plant-digital-twin';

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

  // 3D & Telemetry State
  const [showDigitalTwin, setShowDigitalTwin] = useState(true);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('eq-tk-201');
  const [selectedUnit, setSelectedUnit] = useState<string>('Unit 04 - Hydrocracker & Solvent Bay');
  const [shiftTime, setShiftTime] = useState<string>('');
  const twinSectionRef = useRef<HTMLDivElement>(null);

  // Live Shift Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setShiftTime(
        now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' UTC'
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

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
  const pendingApprovals = permits.filter((p) => p.status === 'PENDING_APPROVAL');
  const clashPermit = permits.find((p) => p.permitNumber === 'PTW-2026-0002') || permits[0];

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

  const handleFocusAssetIn3D = (assetId: string) => {
    setSelectedAssetId(assetId);
    setShowDigitalTwin(true);
    if (twinSectionRef.current) {
      twinSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full space-y-6">
      {/* 1. SCADA Industrial Telemetry Ribbon */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Plant Unit Selector & Live SCADA Indicator */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
                SCADA LINK ACTIVE
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-xs font-mono text-slate-300">42ms latency</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300">
              <span className="text-slate-400">UNIT:</span>
              <select
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white font-medium focus:outline-none focus:border-purple-500"
              >
                <option value="Unit 04 - Hydrocracker & Solvent Bay">Unit 04 - Hydrocracker & Solvent Bay</option>
                <option value="Unit 02 - Aromatics Polymerization">Unit 02 - Aromatics Polymerization</option>
                <option value="Unit 01 - Crude Distillation & Storage">Unit 01 - Crude Distillation & Storage</option>
              </select>
            </div>
          </div>

          {/* Shift Time & Micro-Atmospheric Sensor Array */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            {/* Shift Clock */}
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-slate-300">Shift B:</span>
              <span className="text-white font-bold">{shiftTime || '14:30:00 UTC'}</span>
            </div>

            {/* Ambient Temp */}
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-1.5 text-slate-300">
              <Thermometer className="w-3.5 h-3.5 text-orange-400" />
              <span>38.4°C</span>
            </div>

            {/* Wind Vector */}
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-1.5 text-slate-300">
              <Wind className="w-3.5 h-3.5 text-cyan-400" />
              <span>14 km/h NW</span>
            </div>

            {/* Atmospheric LEL */}
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center gap-1.5 text-emerald-400 font-bold">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>LEL 0.0%</span>
            </div>

            {/* Refresh Button */}
            <button
              onClick={fetchPermits}
              title="Refresh telemetry"
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top Prominent SIMOPS Collision Hazard Alert Banner */}
      <div className="bg-slate-900 border-2 border-amber-600 rounded-2xl p-4 sm:p-5 shadow-xl relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-600 flex items-center justify-center shrink-0 text-amber-400 shadow-md">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black uppercase tracking-wider text-amber-400">
                  LEVEL 3 SIMOPS HAZARD DETECTED
                </span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-950 border border-amber-700 text-amber-300">
                  15m ENVELOPE CLASH
                </span>
              </div>
              <p className="text-sm font-semibold text-white mt-1">
                Hot Work Spark Hazard (Pipe Rack PR-12) overlaps Confined Space Entry buffer (Vessel TK-201).
              </p>
              <p className="text-xs text-amber-200 mt-0.5">
                Flange grinding permits restricted until hydrocarbon degassing and isolation blinds are verified.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => handleFocusAssetIn3D('eq-tk-201')}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-md transition-all"
            >
              <Radar className="w-4 h-4" />
              <span>Inspect Clash in 3D</span>
            </button>
            <Link
              href={clashPermit ? `/permits/${clashPermit.id}` : '#'}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs border border-slate-700 flex items-center gap-1.5 transition-all"
            >
              <span>View PTW-2026-0002</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Interactive Plant Digital Twin (3D WebGL Canvas) */}
      <div ref={twinSectionRef} className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div>
            <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono flex items-center gap-2">
              <span>Facility 3D Digital Twin</span>
              <span className="text-slate-600 text-xs font-normal">|</span>
              <span className="text-xs text-slate-300 font-normal">WebGL 60FPS Hardware Accelerated</span>
            </h2>
          </div>

          <button
            onClick={() => setShowDigitalTwin(!showDigitalTwin)}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white font-mono px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 transition-colors"
          >
            {showDigitalTwin ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Collapse 3D Twin
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Expand 3D Twin
              </>
            )}
          </button>
        </div>

        {showDigitalTwin && (
          <div className="transition-all">
            <PlantDigitalTwin
              selectedAssetId={selectedAssetId}
              onSelectAsset={(asset) => setSelectedAssetId(asset.id)}
            />
          </div>
        )}
      </div>

      {/* 4. KPI Cards Grid (Enterprise SCADA Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Active Work */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
            <span className="font-mono uppercase font-bold tracking-wider">Active Live Work</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-white font-mono">{activePermits.length}</div>
            <span className="text-xs text-emerald-400 font-mono font-semibold">Under Monitoring</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Plant Capacity:</span>
            <span className="font-mono text-slate-200">28% (Nominal)</span>
          </div>
        </div>

        {/* Metric 2: Expiring <2h */}
        <div
          onClick={() => {
            setStatusFilter('ACTIVE');
          }}
          className="bg-slate-900 border border-slate-800 hover:border-amber-500/60 rounded-xl p-4 shadow-lg cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-amber-400 mb-2">
            <span className="font-mono uppercase font-bold tracking-wider">Expiring &lt;2 Hours</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-amber-300 font-mono">
              {expiringSoonPermits.length}
            </div>
            <span className="text-xs text-amber-400 font-mono font-semibold">Shift Handover</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Requires Action:</span>
            <span className="font-mono text-amber-300 font-bold">Extension or Close</span>
          </div>
        </div>

        {/* Metric 3: Pending Approvals */}
        <div
          onClick={() => setPendingOnly(!pendingOnly)}
          className={`bg-slate-900 border rounded-xl p-4 shadow-lg cursor-pointer transition-all group ${
            pendingOnly ? 'border-purple-500 bg-purple-950/20' : 'border-slate-800 hover:border-purple-500/60'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-purple-400 mb-2">
            <span className="font-mono uppercase font-bold tracking-wider">Pending Sign-off</span>
            <ShieldCheck className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-white font-mono">{pendingApprovals.length}</div>
            <span className="text-xs text-purple-400 font-mono font-semibold">
              {pendingOnly ? 'FILTER ACTIVE' : 'Click to Filter'}
            </span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Critical Path:</span>
            <span className="font-mono text-slate-200">Area Owner & Safety</span>
          </div>
        </div>

        {/* Metric 4: SIMOPS Safety Index */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-cyan-400 mb-2">
            <span className="font-mono uppercase font-bold tracking-wider">SIMOPS Safety Index</span>
            <Radar className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-white font-mono">94.8%</div>
            <span className="text-xs text-cyan-400 font-mono font-semibold">1 Clash Zone</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Spatial Buffer:</span>
            <span className="font-mono text-cyan-300">15.0m Radius Checked</span>
          </div>
        </div>
      </div>

      {/* 5. Critical Shift Alerts Section (<2h Expiry) */}
      {expiringSoonPermits.length > 0 && (
        <div className="bg-amber-950/40 border border-amber-600/70 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider font-mono">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>CRITICAL SHIFT ALERT — {expiringSoonPermits.length} PERMIT(S) EXPIRING WITHIN 2 HOURS</span>
            </div>
            <span className="text-xs text-amber-400 font-mono">Immediate Handover or Extension Required</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {expiringSoonPermits.map((p) => (
              <Link
                key={p.id}
                href={`/permits/${p.id}`}
                className="bg-slate-900 border border-amber-800/80 hover:border-amber-400 p-4 rounded-xl flex items-center justify-between group transition-all shadow-md"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-white group-hover:text-amber-300 transition-colors">
                      {p.permitNumber}
                    </span>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {p.equipmentTag || p.areaName}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 line-clamp-1">{p.workDescription}</div>
                  <div className="text-xs text-slate-400 font-mono">
                    Team: {p.contractorTeam} • Requester: {p.requesterName}
                  </div>
                </div>
                <div className="shrink-0 pl-3">
                  <ActiveCountdown plannedEnd={p.plannedEnd} status={p.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 6. Filter & Search Control Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5 text-purple-400" />
            <span>Permit Authorization Registry</span>
          </div>
          <div className="text-xs font-mono text-slate-400">
            Showing {filteredPermits.length} of {permits.length} Records
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Box */}
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tag (TK-201), permit #, contractor..."
              className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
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

          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
            >
              <option value="ALL">All Hazard Types</option>
              <option value="HOT_WORK">Hot Work (Flame/Spark)</option>
              <option value="CONFINED_SPACE">Confined Space Entry</option>
              <option value="WORKING_AT_HEIGHT">Working at Height</option>
              <option value="ELECTRICAL_ISOLATION">Electrical / LOTO</option>
            </select>
          </div>

          {/* Quick Action Chips */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPendingOnly(!pendingOnly)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                pendingOnly
                  ? 'bg-purple-700 text-white border-purple-600 shadow-md'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              My Approvals
            </button>
            <button
              onClick={() => setMineOnly(!mineOnly)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                mineOnly
                  ? 'bg-blue-700 text-white border-blue-600 shadow-md'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              My Permits
            </button>
          </div>
        </div>
      </div>

      {/* 7. Permits Registry Cards */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3 bg-slate-900 rounded-2xl border border-slate-800">
            <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
            <span className="text-xs font-mono text-slate-300">Querying plant permit registry & telemetry...</span>
          </div>
        ) : filteredPermits.length === 0 ? (
          <div className="p-16 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800 space-y-2">
            <ShieldAlert className="w-12 h-12 mx-auto text-slate-500" />
            <div className="font-bold text-white text-base">No permits match the active filters</div>
            <div className="text-xs text-slate-300">
              Try adjusting the search query, clearing filters, or switching plant units.
            </div>
            <button
              onClick={() => {
                setStatusFilter('ALL');
                setTypeFilter('ALL');
                setPendingOnly(false);
                setMineOnly(false);
                setSearchQuery('');
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          filteredPermits.map((permit) => (
            <Link
              key={permit.id}
              href={`/permits/${permit.id}`}
              className="block bg-slate-900 border border-slate-800 hover:border-purple-500/60 rounded-2xl p-4 sm:p-5 transition-all shadow-md hover:shadow-xl group relative overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-black text-white group-hover:text-purple-300 transition-colors">
                    {permit.permitNumber}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-lg bg-slate-950 text-slate-300 border border-slate-800">
                    {getTypeIcon(permit.typeId)}
                    <span className="font-medium font-mono">{permit.typeId.replace(/_/g, ' ')}</span>
                  </div>
                  <PermitBadge status={permit.status as any} size="sm" />
                </div>

                <div className="flex items-center gap-3">
                  <ActiveCountdown plannedEnd={permit.plannedEnd} status={permit.status} />
                  <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-400 group-hover:text-white group-hover:border-purple-500 transition-all">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="text-sm font-semibold text-slate-200 mb-3 leading-relaxed">
                {permit.workDescription}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 font-mono pt-3 border-t border-slate-800">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-400">Location:</span> {permit.areaName}
                </div>
                {permit.equipmentTag && (
                  <div className="flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-slate-400">Asset:</span>{' '}
                    <span className="text-purple-300 font-bold">{permit.equipmentTag}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400">Contractor:</span> {permit.contractorTeam}
                </div>
                <div>
                  <span className="text-slate-400">Requester:</span> {permit.requesterName}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
