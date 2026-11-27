'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Printer,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Activity,
  Gauge,
  Layers,
  Cpu,
  Flame,
  Box,
  Zap,
  ArrowRight,
  Crosshair,
  QrCode,
  Radio,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { QRCodeSVG } from '@/components/permits/qr-code';

interface SpecAsset {
  id: string;
  tag: string;
  name: string;
  type: string;
  unit: string;
  designPressure: string;
  mawp: string;
  tempLimits: string;
  processMedium: string;
  metallurgy: string;
  volumeHeight: string;
  atexZone: string;
  coordinates: { x: string; y: string; z: string; grid: string };
  simopsClash: {
    hasClash: boolean;
    permitRef: string;
    description: string;
    distance: string;
    requiredRadius: string;
    margin: string;
    controls: string[];
  };
  isolationPoints: Array<{
    point: string;
    tag: string;
    description: string;
    status: string;
    verifiedBy: string;
  }>;
}

const ASSET_SPECIFICATIONS: Record<string, SpecAsset> = {
  'TK-201': {
    id: 'eq-tk-201',
    tag: 'TAG-TK-201',
    name: 'Solvent Recovery Pressure Vessel & Flash Drum Assembly',
    type: 'CLASS 1 FLASH VESSEL',
    unit: 'Unit 4 // Catalytic Cracking & Solvent Recovery Complex',
    designPressure: '10.5 bar (g) [Hydrostatic: 15.75 bar]',
    mawp: '12.1 bar [Relief Valve: 11.8 bar]',
    tempLimits: '-20°C to +185°C [Design Metal: 220°C]',
    processMedium: 'Hydrocarbon Class 1 (Heptane / Toluene vapor fraction)',
    metallurgy: 'SA-516 Grade 70 (Normalized Carbon Steel) + 3mm CA',
    volumeHeight: '42.5 m³ | 12.80 m H × 2,400 mm ID',
    atexZone: 'ATEX ZONE 1 / 21 EX D IIB T4 GB',
    coordinates: { x: '142.50m', y: '88.20m', z: '+14.20m', grid: 'BAY 04-ALPHA' },
    simopsClash: {
      hasClash: true,
      permitRef: 'PTW-2026-0019',
      description: 'Concurrent Hot Work Grinding & Oxy-Acetylene Cutting on Pipe Rack PR-12',
      distance: '13.20 m',
      requiredRadius: '15.00 m',
      margin: '-1.80 m (OVERLAP BREACH)',
      controls: [
        'Fire-rated certified spark containment tarpaulin (1000°C) draped over PR-12 deck',
        'Continuous nitrogen vapor blanket purge active on open TK-201 manway (45 Nm³/hr)',
        'Dedicated certified fire & gas watch sentinel stationed at Grid Bay 04',
      ],
    },
    isolationPoints: [
      {
        point: 'POINT A: FLANGE FL-201-A',
        tag: '#BLIND-8831',
        description: '6" ANSI 300# Suction Line Flange spectacle blind rotated to blind position. Gasket replaced.',
        status: 'BLIND APPLIED',
        verifiedBy: 'Lead Mech Tech (R. Kumar)',
      },
      {
        point: 'POINT B: AGITATOR MOTOR M-201',
        tag: '#RED-1044',
        description: '480V 75kW Breaker Cubicle CB-12 at Substation SW-03 racked out, padlocked. Multimeter tested dead.',
        status: 'ZERO ENERGY TESTED',
        verifiedBy: 'Sr. Elec Tech (A. Sengupta)',
      },
      {
        point: 'POINT C: SOLVENT VALVE PCV-201',
        tag: '#PNEU-4402',
        description: 'Pneumatic feed actuator isolated, air supply drained to 0.0 bar, mechanical lockout hasp clamped.',
        status: 'HASP LOCKED',
        verifiedBy: 'Instrument Tech (M. David)',
      },
    ],
  },
  'PR-12': {
    id: 'eq-pr-12',
    tag: 'TAG-PR-12',
    name: 'Structural Pipe Rack PR-12 Main Overhead Header',
    type: 'STRUCTURAL TRUSS & HEADER',
    unit: 'Unit 4 // Inter-Plant Utility & Hydrocarbon Rack',
    designPressure: '18.0 bar (g) HP Steam / 8.0 bar Hydrocarbon',
    mawp: '22.0 bar',
    tempLimits: '-10°C to +350°C (Steam Traced)',
    processMedium: 'Multi-Product Header (HP Steam, Toluene, Benzene)',
    metallurgy: 'ASTM A106 Gr B Seamless Carbon Steel / Structural A36',
    volumeHeight: '64.0 m Span | Level +18.5 m Elevation',
    atexZone: 'ATEX ZONE 1 / 21 EX D IIB T3',
    coordinates: { x: '155.70m', y: '88.20m', z: '+18.50m', grid: 'BAY 04-BETA' },
    simopsClash: {
      hasClash: true,
      permitRef: 'PTW-2026-0002',
      description: 'Hot Work Grinding directly adjacent to TK-201 Solvent Recovery Vessel manway',
      distance: '13.20 m',
      requiredRadius: '15.00 m',
      margin: '-1.80 m (OVERLAP BREACH)',
      controls: [
        'Continuous LEL monitoring at PR-12 base',
        'Certified fire blanket containment enclosure around cutting zone',
        'Radio link directly with Central Control Room Operator',
      ],
    },
    isolationPoints: [
      {
        point: 'POINT A: STEAM HEADER ISOLATION',
        tag: '#VLV-STEAM-09',
        description: 'Main HP steam isolation gate valve closed and chained with high-temp padlock.',
        status: 'VALVE CHAINED',
        verifiedBy: 'Utility Lead (T. Murugan)',
      },
      {
        point: 'POINT B: FLANGE EXPANSION JOINT',
        tag: '#BLIND-9011',
        description: 'Spectacle blind inserted at expansion loop joint 4B.',
        status: 'BLIND APPLIED',
        verifiedBy: 'Lead Mech Tech (R. Kumar)',
      },
    ],
  },
  'P-301A': {
    id: 'eq-p-301a',
    tag: 'TAG-P-301A',
    name: 'Centrifugal Slurry Recirculation Pump P-301A',
    type: 'ROTATING EQUIPMENT',
    unit: 'Unit 2 // Polymerization Slurry Loop',
    designPressure: '16.0 bar (g) Casing Rating',
    mawp: '18.5 bar',
    tempLimits: 'Ambient to +95°C',
    processMedium: 'Viscous Polymer Slurry & Catalytic Residuals',
    metallurgy: '316L Stainless Steel Casing with Hastelloy Impeller',
    volumeHeight: 'Flow: 340 m³/hr | Head: 68 m | Zero RPM',
    atexZone: 'ATEX ZONE 1 EX D IIC T4',
    coordinates: { x: '118.00m', y: '64.50m', z: '+0.50m', grid: 'PUMP BAY 02' },
    simopsClash: {
      hasClash: false,
      permitRef: 'NONE',
      description: 'No active spatial interference within 15.0m exclusion perimeter',
      distance: '28.40 m to nearest active permit',
      requiredRadius: '15.00 m',
      margin: '+13.40 m (SAFE SEPARATION)',
      controls: ['Standard local barricading and safety perimeter barrier tape erected'],
    },
    isolationPoints: [
      {
        point: 'POINT A: 415V MOTOR BREAKER',
        tag: '#MCC-P301A',
        description: 'Breaker compartment racked out to disconnected position, red lockout hasp affixed.',
        status: 'ZERO ENERGY TESTED',
        verifiedBy: 'Plant Electrician (K. Swamy)',
      },
      {
        point: 'POINT B: SUCTION / DISCHARGE VALVES',
        tag: '#LOCK-VALVE-31',
        description: 'Both suction 8" and discharge 6" butterfly valves locked closed with cable lockouts.',
        status: 'VALVES LOCKED',
        verifiedBy: 'Operations Tech (V. Raman)',
      },
    ],
  },
};

export default function SwissGridSpecsPage() {
  const [selectedAssetKey, setSelectedAssetKey] = useState<string>('TK-201');
  const asset = ASSET_SPECIFICATIONS[selectedAssetKey] || ASSET_SPECIFICATIONS['TK-201'];

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-amber-500 selection:text-black">
      {/* 1. TOP DOCUMENT CONTROL MASTHEAD (SWISS INTERNATIONAL TYPOGRAPHIC STYLE) */}
      <header className="border-b border-zinc-800 bg-zinc-950 px-4 sm:px-8 py-5">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
              <span className="px-2 py-0.5 bg-amber-500 text-black font-black uppercase tracking-widest text-xs">
                PTW-2026-0002
              </span>
              <span className="text-zinc-300 uppercase tracking-wider">
                DOSSIER TECHNIQUE // ASSET ENGINEERING SPECIFICATION
              </span>
              <span className="px-2 py-0.5 bg-zinc-900 text-zinc-300 border border-zinc-800 text-xs">
                ISO 45001 // DIN EN 13445-3 // OSHA 1910.119
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white font-display" style={{ textWrap: 'balance' }}>
              {asset.name}
            </h1>
            <div className="text-xs font-mono text-zinc-300">
              FACILITY: MANALI PETROCHEMICALS COMPLEX // {asset.unit}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 flex items-center gap-2 transition-colors font-bold"
            >
              <Printer className="w-4 h-4 text-amber-500" />
              <span>PRINT A3 DOSSIER</span>
            </button>
            <Link
              href="/dashboard"
              className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 flex items-center gap-2 transition-colors font-bold"
            >
              <RotateCcw className="w-4 h-4 text-cyan-400" />
              <span>RETURN TO SCADA</span>
            </Link>
          </div>
        </div>

        {/* Asset Selector Strip */}
        <div className="max-w-7xl mx-auto mt-4 pt-3 border-t border-zinc-800 flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="text-zinc-400 uppercase mr-2 font-bold">ACTIVE ASSET FILE:</span>
          {Object.keys(ASSET_SPECIFICATIONS).map((key) => (
            <button
              key={key}
              onClick={() => setSelectedAssetKey(key)}
              className={`px-3.5 py-1.5 border transition-all text-xs font-bold ${
                selectedAssetKey === key
                  ? 'bg-white text-black font-black border-white'
                  : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:text-white hover:border-zinc-700'
              }`}
            >
              {key} — {ASSET_SPECIFICATIONS[key].tag}
            </button>
          ))}
        </div>
      </header>

      {/* 2. MAIN TECHNICAL DOSSIER CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-8">
        {/* HIGH-CONTRAST ORTHOGRAPHIC CAD BLUEPRINT HERO */}
        <section className="bg-zinc-950 border border-zinc-800 p-5 sm:p-7 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between pb-4 border-b border-zinc-800 gap-3 font-mono text-xs">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 bg-amber-500"></span>
              <span className="text-white font-bold tracking-wider uppercase">
                CAD ORTHOGRAPHIC SCHEMATIC ELEVATION: DIN 13445
              </span>
            </div>
            <div className="flex items-center gap-4 text-zinc-300">
              <span>COORD: X {asset.coordinates.x} | Y {asset.coordinates.y} | Z {asset.coordinates.z}</span>
              <span className="text-zinc-600">|</span>
              <span className="text-amber-400 font-bold">{asset.coordinates.grid}</span>
            </div>
          </div>

          {/* High-Contrast Technical Blueprint Canvas Viewport */}
          <div className="mt-5 relative bg-black border border-zinc-800 p-4 sm:p-6 flex flex-col items-center justify-center min-h-[380px] lg:min-h-[460px] overflow-hidden">
            {/* Coordinate HUD Float (Top Left) */}
            <div className="absolute top-4 left-4 z-10 font-mono text-xs text-zinc-300 bg-zinc-950 border border-zinc-800 p-3 pointer-events-none space-y-0.5 shadow-md">
              <div className="text-amber-400 font-bold">PROJECTION: ORTHOGRAPHIC 1:50</div>
              <div>DATUM: EL +14200.00 mm</div>
              <div>GRID ALIGNMENT: 340° NNW</div>
              <div className="text-emerald-400 font-bold">PROCESS STATE: DEGASSING / LOTO</div>
            </div>

            {/* SIMOPS Buffer Float (Top Right) */}
            <div className="absolute top-4 right-4 z-10 font-mono text-xs bg-red-950 border border-red-700 text-red-200 px-3.5 py-2 flex items-center gap-2.5 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              <span className="font-bold">15.0m SIMOPS BUFFER // CLASH ZONE ACTIVE</span>
            </div>

            {/* High-Contrast Stark Monochrome Vector Blueprint */}
            <div className="relative w-full max-w-4xl z-0 flex items-center justify-center py-6">
              <svg
                viewBox="0 0 900 400"
                className="w-full h-auto max-h-[380px] text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                {/* Center Datum Line */}
                <line x1="50" y1="200" x2="850" y2="200" stroke="#52525b" strokeDasharray="6 4" />
                <line x1="450" y1="20" x2="450" y2="380" stroke="#52525b" strokeDasharray="6 4" />

                {/* Concentric 15m SIMOPS Radial Clash Envelope (Red Stippled) */}
                <circle cx="450" cy="200" r="160" stroke="#ef4444" strokeWidth="2" strokeDasharray="8 6" />
                <text x="210" y="32" fill="#ef4444" fontSize="14" fontFamily="monospace" fontWeight="bold">
                  15.0m HOT WORK EXCLUSION RADIUS
                </text>

                {/* Vessel Body Shell (Cylinder with Hemispherical Dished Heads) */}
                <rect x="360" y="80" width="180" height="240" rx="40" stroke="#ffffff" strokeWidth="2.5" fill="#09090b" />
                
                {/* Vessel Shell Stiffener Rings */}
                <line x1="360" y1="130" x2="540" y2="130" stroke="#71717a" strokeWidth="1.5" />
                <line x1="360" y1="200" x2="540" y2="200" stroke="#71717a" strokeWidth="1.5" />
                <line x1="360" y1="270" x2="540" y2="270" stroke="#71717a" strokeWidth="1.5" />

                {/* Top Manway Flange M1 */}
                <rect x="420" y="45" width="60" height="35" stroke="#ffffff" strokeWidth="2" fill="#18181b" />
                <line x1="410" y1="45" x2="490" y2="45" stroke="#f59e0b" strokeWidth="3" />
                <text x="495" y="65" fill="#f59e0b" fontSize="14" fontFamily="monospace" fontWeight="bold">
                  M1: 24" 150# RF MANWAY (BLINDED)
                </text>

                {/* Bottom Sump & Drain Nozzle N3 */}
                <rect x="435" y="320" width="30" height="30" stroke="#ffffff" strokeWidth="2" fill="#18181b" />
                <line x1="420" y1="350" x2="480" y2="350" stroke="#38bdf8" strokeWidth="2.5" />
                <text x="495" y="354" fill="#38bdf8" fontSize="14" fontFamily="monospace">
                  N3: 8" SLUDGE DRAIN
                </text>

                {/* Side Inlet Nozzle N1 with Flange */}
                <line x1="260" y1="160" x2="360" y2="160" stroke="#ffffff" strokeWidth="2.5" />
                <rect x="250" y="150" width="10" height="20" stroke="#f59e0b" strokeWidth="2" fill="#f59e0b" />
                <text x="60" y="165" fill="#e4e4e7" fontSize="14" fontFamily="monospace">
                  N1: INLET 4" ANSI 300#
                </text>

                {/* Side Vapor Outlet Nozzle N2 */}
                <line x1="540" y1="120" x2="640" y2="120" stroke="#ffffff" strokeWidth="2.5" />
                <rect x="640" y="110" width="10" height="20" stroke="#38bdf8" strokeWidth="2" fill="#38bdf8" />
                <text x="660" y="125" fill="#e4e4e7" fontSize="14" fontFamily="monospace">
                  N2: VAPOR OUT 6" 300#
                </text>

                {/* Concurrent Adjacent Pipe Rack PR-12 Section (Hazardous Grinding Source) */}
                <rect x="665" y="185" width="215" height="115" stroke="#f59e0b" strokeWidth="2" fill="#18181b" />
                <line x1="665" y1="220" x2="880" y2="220" stroke="#71717a" strokeWidth="1.5" />
                <line x1="665" y1="260" x2="880" y2="260" stroke="#71717a" strokeWidth="1.5" />
                <text x="675" y="210" fill="#f59e0b" fontSize="14" fontFamily="monospace" fontWeight="bold">
                  PIPE RACK PR-12
                </text>
                <text x="675" y="245" fill="#ef4444" fontSize="14" fontFamily="monospace">
                  HOT WORK GRINDING
                </text>
                <text x="675" y="280" fill="#d4d4d8" fontSize="14" fontFamily="monospace">
                  DISTANCE: 13.20m (&lt;15m)
                </text>

                {/* Dimension Arrows between Vessel and PR-12 */}
                <line x1="540" y1="240" x2="665" y2="240" stroke="#ef4444" strokeWidth="2" />
                <polygon points="540,240 548,236 548,244" fill="#ef4444" />
                <polygon points="665,240 657,236 657,244" fill="#ef4444" />
                <text x="555" y="224" fill="#ef4444" fontSize="14" fontFamily="monospace" fontWeight="bold">
                  13.20m BREACH
                </text>
              </svg>
            </div>

            {/* Bottom Nozzle Specification Matrix */}
            <div className="w-full mt-4 pt-3 border-t border-zinc-800 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
              <div className="bg-zinc-950 p-3 border border-zinc-800">
                <span className="text-zinc-400 block text-xs">N1 PROCESS INLET</span>
                <span className="text-white font-bold">4" ANSI 300# RF (180°)</span>
              </div>
              <div className="bg-zinc-950 p-3 border border-zinc-800">
                <span className="text-zinc-400 block text-xs">N2 VAPOR OUTLET</span>
                <span className="text-white font-bold">6" ANSI 300# RF (TOP EL)</span>
              </div>
              <div className="bg-zinc-950 p-3 border border-zinc-800">
                <span className="text-zinc-400 block text-xs">N3 SLUDGE DRAIN</span>
                <span className="text-white font-bold">8" ANSI 150# RF (SUMP)</span>
              </div>
              <div className="bg-zinc-950 p-3 border border-zinc-800">
                <span className="text-zinc-400 block text-xs">M1 MANWAY ENCLOSURE</span>
                <span className="text-amber-400 font-bold">24" 150# HINGED COVER</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5 SWISS MODULAR NUMBERED SPECIFICATION BLOCKS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* ========================================================
              BLOCK 01: Process Envelope Specifications (Columns: 7)
              ======================================================== */}
          <section className="lg:col-span-7 bg-zinc-950 border border-zinc-800 p-6 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2" style={{ textWrap: 'balance' }}>
                  <span className="text-amber-500 font-mono">01.</span>
                  <span>Process Envelope Specifications</span>
                </h2>
                <span className="text-5xl sm:text-6xl font-black text-zinc-500 select-none leading-none -mt-2">
                  01
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 font-mono text-xs">
                <div className="bg-zinc-900 border border-zinc-800 p-3.5">
                  <span className="text-zinc-300 text-xs uppercase block tracking-wider font-semibold">Design Pressure (Pd)</span>
                  <span className="text-white font-bold text-sm block mt-0.5">{asset.designPressure}</span>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-3.5">
                  <span className="text-zinc-300 text-xs uppercase block tracking-wider font-semibold">MAWP Operating Limit</span>
                  <span className="text-amber-400 font-bold text-sm block mt-0.5">{asset.mawp}</span>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-3.5">
                  <span className="text-zinc-300 text-xs uppercase block tracking-wider font-semibold">Process Medium</span>
                  <span className="text-white font-bold text-sm block mt-0.5 truncate">{asset.processMedium}</span>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-3.5">
                  <span className="text-zinc-300 text-xs uppercase block tracking-wider font-semibold">Thermal Range</span>
                  <span className="text-white font-bold text-sm block mt-0.5">{asset.tempLimits}</span>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-3.5">
                  <span className="text-zinc-300 text-xs uppercase block tracking-wider font-semibold">Shell Metallurgy</span>
                  <span className="text-white font-bold text-sm block mt-0.5">{asset.metallurgy}</span>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-3.5">
                  <span className="text-zinc-300 text-xs uppercase block tracking-wider font-semibold">Internal Dimensions</span>
                  <span className="text-white font-bold text-sm block mt-0.5">{asset.volumeHeight}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-zinc-300">
              <span className="text-amber-400 font-bold">{asset.atexZone}</span>
              <span>PRESSURE CODE: ASME SEC VIII DIV 1</span>
            </div>
          </section>

          {/* ========================================================
              BLOCK 02: Atmospheric Multi-Gas Limits (Columns: 5)
              ======================================================== */}
          <section className="lg:col-span-5 bg-zinc-950 border border-zinc-800 p-6 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2" style={{ textWrap: 'balance' }}>
                  <span className="text-amber-500 font-mono">02.</span>
                  <span>Atmospheric Gas Limits</span>
                </h2>
                <span className="text-5xl sm:text-6xl font-black text-zinc-500 select-none leading-none -mt-2">
                  02
                </span>
              </div>

              <div className="space-y-3 mt-6 font-mono text-xs">
                {/* Oxygen */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">O₂ (OXYGEN)</span>
                      <span className="text-zinc-300 text-xs">19.5% - 23.5% NOMINAL</span>
                    </div>
                    <div className="text-xs text-emerald-400 mt-0.5">Safe Breathing Band Confirmed</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-emerald-400">20.6%</span>
                    <span className="block text-xs text-zinc-400">VOL CONC</span>
                  </div>
                </div>

                {/* LEL */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">LEL (HYDROCARBONS)</span>
                      <span className="text-zinc-300 text-xs">CEILING &lt; 5.0%</span>
                    </div>
                    <div className="text-xs text-emerald-400 mt-0.5">Combustible Vapor Suppressed</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-emerald-400">1.2%</span>
                    <span className="block text-xs text-zinc-400">LEL LEVEL</span>
                  </div>
                </div>

                {/* H2S */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">H₂S (HYDROGEN SULFIDE)</span>
                      <span className="text-zinc-300 text-xs">PEL &lt; 10.0 PPM</span>
                    </div>
                    <div className="text-xs text-emerald-400 mt-0.5">Zero Residual Toxic Gas</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-emerald-400">0.00</span>
                    <span className="block text-xs text-zinc-400">PPM VOL</span>
                  </div>
                </div>

                {/* CO */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">CO (CARBON MONOXIDE)</span>
                      <span className="text-zinc-300 text-xs">CEILING &lt; 25.0 PPM</span>
                    </div>
                    <div className="text-xs text-emerald-400 mt-0.5">Safe Ambient Level</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold text-emerald-400">2.0</span>
                    <span className="block text-xs text-zinc-400">PPM VOL</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between text-xs font-mono text-zinc-300">
              <span>SNIFFER: DRÄGER X-AM 5000</span>
              <span className="text-emerald-400 font-bold">BUMP TEST: PASSED</span>
            </div>
          </section>

          {/* ========================================================
              BLOCK 03: SIMOPS Clash Vectors & Buffer Perimeter (Columns: 12)
              ======================================================== */}
          <section className="lg:col-span-12 bg-zinc-950 border-2 border-red-700 p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2" style={{ textWrap: 'balance' }}>
                  <span className="text-red-500 font-mono">03.</span>
                  <span>SIMOPS Spatial Clash Vector &amp; 15.0m Buffer Analysis</span>
                </h2>
              </div>
              <span className="text-5xl sm:text-6xl font-black text-zinc-500 select-none leading-none -mt-2">
                03
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6 font-mono text-xs">
              <div className="bg-red-950/40 border border-red-800 p-4 space-y-3">
                <div className="flex items-center justify-between text-red-400 font-bold">
                  <span>CONFLICT FLAG: LEVEL 3 CO-ACTIVITY</span>
                  <span className="px-2 py-0.5 bg-red-600 text-white font-bold text-xs">CRITICAL</span>
                </div>
                <div className="text-sm font-bold text-white">{asset.simopsClash.description}</div>
                <div className="space-y-1.5 text-red-200">
                  <div>Permit Reference: <strong className="text-white">{asset.simopsClash.permitRef}</strong></div>
                  <div>Calculated Distance: <strong className="text-red-400">{asset.simopsClash.distance}</strong></div>
                  <div>Mandatory Exclusion Radius: <strong className="text-white">{asset.simopsClash.requiredRadius}</strong></div>
                  <div className="pt-1 text-red-400 font-bold">BREACH STATUS: {asset.simopsClash.margin}</div>
                </div>
              </div>

              <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-4 space-y-3">
                <span className="text-xs text-amber-400 font-bold tracking-wider uppercase block">
                  Mandatory Co-Activity Interlocked Controls
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {asset.simopsClash.controls.map((ctrl, idx) => (
                    <div key={idx} className="bg-black border border-zinc-800 p-3 space-y-1">
                      <div className="text-amber-400 font-bold text-xs flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                        <span>CONTROL 0{idx + 1}</span>
                      </div>
                      <p className="text-zinc-200 text-sm leading-relaxed">{ctrl}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-300">
                  <span className="text-emerald-400 font-bold">ALL 3 INTERLOCKS VERIFIED BY SITE SAFETY LEAD</span>
                  <span>TIME LOG: 14:15 IST</span>
                </div>
              </div>
            </div>
          </section>

          {/* ========================================================
              BLOCK 04: Mechanical & Electrical Isolation (Columns: 6)
              ======================================================== */}
          <section className="lg:col-span-6 bg-zinc-950 border border-zinc-800 p-6 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2" style={{ textWrap: 'balance' }}>
                  <span className="text-amber-500 font-mono">04.</span>
                  <span>Mechanical &amp; Electrical Isolation (LOTO)</span>
                </h2>
                <span className="text-5xl sm:text-6xl font-black text-zinc-500 select-none leading-none -mt-2">
                  04
                </span>
              </div>

              <div className="mt-6 space-y-3 font-mono text-xs">
                {asset.isolationPoints.map((iso, idx) => (
                  <div key={idx} className="bg-zinc-900 border border-zinc-800 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white uppercase">{iso.point}</span>
                      <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-bold text-xs border border-amber-600">
                        {iso.status}
                      </span>
                    </div>
                    <p className="text-zinc-200 text-sm leading-relaxed">{iso.description}</p>
                    <div className="text-xs text-zinc-300 flex items-center justify-between pt-1 border-t border-zinc-800">
                      <span>TAG: <strong className="text-white">{iso.tag}</strong></span>
                      <span className="text-emerald-400 font-semibold">{iso.verifiedBy}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 text-xs font-mono text-zinc-300 flex items-center justify-between">
              <span>OSHA 1910.147 COMPLIANT</span>
              <span className="text-white font-bold">TOTAL LOCKS ACTIVE: 08</span>
            </div>
          </section>

          {/* ========================================================
              BLOCK 05: Cryptographic Authorization Matrix (Columns: 6)
              ======================================================== */}
          <section className="lg:col-span-6 bg-zinc-950 border border-zinc-800 p-6 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-start justify-between border-b border-zinc-800 pb-4">
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2" style={{ textWrap: 'balance' }}>
                  <span className="text-amber-500 font-mono">05.</span>
                  <span>Cryptographic Authorization Matrix</span>
                </h2>
                <span className="text-5xl sm:text-6xl font-black text-zinc-500 select-none leading-none -mt-2">
                  05
                </span>
              </div>

              <div className="mt-6 space-y-3 font-mono text-xs">
                {/* 1. Performing Authority */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-white text-xs">01. PERFORMING AUTHORITY</span>
                    </div>
                    <div className="text-xs text-zinc-300 mt-0.5">Rajesh Kumar (Lead Mechanical Contractor)</div>
                    <div className="text-xs text-zinc-400 mt-0.5">SHA-256: 8f4b0021c...9931</div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 text-xs font-bold border border-emerald-800">
                      VERIFIED
                    </span>
                    <span className="block text-xs text-zinc-400 mt-1">13:42:10 IST</span>
                  </div>
                </div>

                {/* 2. Industrial Hygienist */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-white text-xs">02. INDUSTRIAL HYGIENIST</span>
                    </div>
                    <div className="text-xs text-zinc-300 mt-0.5">R. Venkatesh (CIH Reg #4491)</div>
                    <div className="text-xs text-zinc-400 mt-0.5">SHA-256: c3e1bb990...77b2</div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 text-xs font-bold border border-emerald-800">
                      VERIFIED
                    </span>
                    <span className="block text-xs text-zinc-400 mt-1">13:50:22 IST</span>
                  </div>
                </div>

                {/* 3. Safety Lead */}
                <div className="bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-white text-xs">03. PROCESS SAFETY AUTHORITY</span>
                    </div>
                    <div className="text-xs text-zinc-300 mt-0.5">Priya Sharma (Sr. Safety Specialist)</div>
                    <div className="text-xs text-zinc-400 mt-0.5">SHA-256: 4a90ff881...df19</div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 text-xs font-bold border border-emerald-800">
                      VERIFIED
                    </span>
                    <span className="block text-xs text-zinc-400 mt-1">14:10:05 IST</span>
                  </div>
                </div>

                {/* 4. Superintendent - ACTION REQUIRED */}
                <div className="bg-amber-950/30 border border-amber-600 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                      <span className="font-bold text-white text-xs">04. OPERATIONS SUPERINTENDENT</span>
                    </div>
                    <span className="px-2 py-0.5 bg-amber-500 text-black text-xs font-black">ACTION REQUIRED</span>
                  </div>
                  <div className="text-xs text-zinc-200">Senthil Nathan (Unit 4 Area Superintendent)</div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-amber-300">Requires Digital Countersign &amp; Hardware PIN</span>
                    <button
                      onClick={() => alert('Superintendent signature simulated & recorded in cryptographic WAL trail.')}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider transition-colors shadow-md"
                    >
                      SEAL &amp; COUNTERSIGN
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 text-xs font-mono text-zinc-300 flex items-center justify-between">
              <span>WAL COMMIT: #wal_tx_881923</span>
              <span className="text-emerald-400 font-bold">ISO 27001 AUDIT READY</span>
            </div>
          </section>
        </div>

        {/* 3. DOSSIER FOOTER WATERMARK & REVISION CONTROL */}
        <footer className="border-t border-zinc-800 pt-6 pb-12 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="text-white font-bold">OPMAINT INDUSTRIAL PETROSAFE v4.2</span>
            <span>|</span>
            <span>SPECIFICATION ENGINE: SWISS-GRID ISO 13445</span>
          </div>
          <div>CONFIDENTIAL PROCESS ENGINEERING DOSSIER // POSTGRESQL WAL IMMUTABLE</div>
        </footer>
      </main>
    </div>
  );
}
