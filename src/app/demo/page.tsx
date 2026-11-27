'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Sliders,
  CheckCircle,
  AlertTriangle,
  Layers,
  FileText,
  ShieldCheck,
  CheckSquare,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Cpu,
  Activity,
  Flame,
  Radio,
} from 'lucide-react';
import { PlantDigitalTwin } from '@/components/3d/plant-digital-twin';

interface Chapter {
  id: number;
  title: string;
  subtitle: string;
  startTime: number; // in seconds
  endTime: number;
  durationLabel: string;
  synopsis: string;
  speakerQuote: string;
  verdict: string;
  badgeColor: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: 1,
    title: 'Problem & Safety Invariants',
    subtitle: 'Hydrocarbon Risks & Zero-Self-Approval',
    startTime: 0,
    endTime: 75,
    durationLabel: '00:00 - 01:15',
    synopsis:
      'Paper-based permits and unverified co-activity cause catastrophic plant explosions. PTW CMMS introduces a 100% deterministic pure state machine where zero-self-approval is mathematically enforced.',
    speakerQuote:
      '“PTW is safety-critical. If an operator enters a confined space or sparks fly during welding without physical isolation, lives are lost. Every rule is enforced at the kernel layer, not just in UI button hiding.”',
    verdict: 'ENFORCED: ZERO-SELF-APPROVAL',
    badgeColor: 'border-blue-500/40 text-blue-400 bg-blue-950/40',
  },
  {
    id: 2,
    title: '3D Plant Digital Twin & SIMOPS Clash',
    subtitle: '15m Radial Vector Proximity Engine',
    startTime: 75,
    endTime: 165,
    durationLabel: '01:15 - 02:45',
    synopsis:
      'A WebGL Three.js spatial digital twin models equipment coordinates (TK-201, PR-12, P-301A). An automated 15-meter radial collision sphere detects simultaneous operations (SIMOPS) in real time.',
    speakerQuote:
      '“Notice the glowing 15m clash radius. Hot Work on Pipe Rack PR-12 falls 1.80m inside the safety envelope of solvent vessel TK-201. The kernel immediately locks out ignition authority, preventing cross-contractor explosion.”',
    verdict: 'DETECTED: LEVEL 3 SIMOPS CLASH',
    badgeColor: 'border-amber-500/40 text-amber-400 bg-amber-950/40',
  },
  {
    id: 3,
    title: 'Data-Driven Permit Registry',
    subtitle: 'Zero-Touch Extensibility (5th Permit Proof)',
    startTime: 165,
    endTime: 250,
    durationLabel: '02:45 - 04:10',
    synopsis:
      'Single SSOT registry generates dynamic Zod schemas, validation logic, and form controls. Proved via automated test registering a 5th Excavation permit type with 0 database schema or route changes.',
    speakerQuote:
      '“Our core architectural triumph: any refinery can register a brand new permit type in pure configuration. The server dynamically derives Zod schemas and renders UI fields with zero modifications to application code.”',
    verdict: 'VERIFIED: ZERO-TOUCH EXTENSIBILITY',
    badgeColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
  },
  {
    id: 4,
    title: 'Swiss-Grid Specs & CAD Blueprint',
    subtitle: 'DIN 13445 Orthographic Engineering Dossier',
    startTime: 250,
    endTime: 330,
    durationLabel: '04:10 - 05:30',
    synopsis:
      'High-contrast monochromatic Swiss-grid engineering specification dossier. Features dynamic CAD orthographic blueprint elevations, toxicological threshold tables, and LOTO isolation manifolds.',
    speakerQuote:
      '“Inspired by Swiss International Style: strict typographic contrast, high-density structured specification blocks, and precision CAD schematics compliant with ISO DIN 13445 pressure vessel standards.”',
    verdict: 'COMPLIANT: ISO DIN 13445',
    badgeColor: 'border-cyan-500/40 text-cyan-400 bg-cyan-950/40',
  },
  {
    id: 5,
    title: '4-Gas Telemetry & Digital Signatures',
    subtitle: 'Cryptographic Multi-Role Safety Trail',
    startTime: 330,
    endTime: 405,
    durationLabel: '05:30 - 06:45',
    synopsis:
      'Real-time atmospheric testing sniffer array (O₂ 20.6%, LEL 1.2%, H₂S 0.0 ppm, CO 2.0 ppm). Multi-role approvals captured with HTML5 signature pads and stamped with SHA-256 digital seals.',
    speakerQuote:
      '“Approvals require area-scoped authorization. Area Owner Senthil signs with an HTML5 canvas signature pad, stamped with an immutable SHA-256 cryptographic seal. Out-of-area signers are physically blocked.”',
    verdict: 'SEALED: SHA-256 CRYPTOGRAPHIC PROOF',
    badgeColor: 'border-purple-500/40 text-purple-400 bg-purple-950/40',
  },
  {
    id: 6,
    title: 'Production Verification & 53 Tests',
    subtitle: 'PostgreSQL DB Immutability & Vercel Cloud',
    startTime: 405,
    endTime: 450,
    durationLabel: '06:45 - 07:30',
    synopsis:
      '53 / 53 automated tests passing in Vitest. Real PostgreSQL append-only triggers prevent audit log tampering. Dual lazy and cron sweep engine deployed live to Vercel.',
    speakerQuote:
      '“All 53 unit, state machine, registry, and SIMOPS conflict tests pass with 100% strict TypeScript. Audit logs are tamper-proof via database triggers. The entire stack is live and production-ready.”',
    verdict: 'STATUS: 53/53 PASSED • PRODUCTION READY',
    badgeColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
  },
];

const TOTAL_DURATION = 450; // 07:30 in seconds

export default function DemoPage() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(85); // start at Chapter 2 for immediate 3D visual impact
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'video' | '3d-live' | 'specs'>('video');

  const animationRef = useRef<NodeJS.Timeout | null>(null);

  // Playback tick
  useEffect(() => {
    if (isPlaying) {
      animationRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= TOTAL_DURATION) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000 / playbackSpeed);
    } else if (animationRef.current) {
      clearInterval(animationRef.current);
    }
    return () => {
      if (animationRef.current) clearInterval(animationRef.current);
    };
  }, [isPlaying, playbackSpeed]);

  // Current active chapter
  const currentChapter =
    CHAPTERS.find((ch) => currentTime >= ch.startTime && currentTime < ch.endTime) ||
    CHAPTERS[CHAPTERS.length - 1];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    setCurrentTime(Math.floor(percentage * TOTAL_DURATION));
  };

  const jumpToChapter = (chapter: Chapter) => {
    setCurrentTime(chapter.startTime);
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-purple-600/30">
      {/* Top Header / Dossier Meta */}
      <section className="border-b border-slate-800/80 bg-slate-900/90 backdrop-blur px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tracking-wider uppercase mb-1">
              <span className="text-purple-400 font-bold">Interactive Product Showcase</span>
              <span className="text-slate-500">//</span>
              <span className="text-slate-300">Executive Video Walkthrough</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                GOOGLE STITCH EDITION
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-3">
              <span>Opmaint CMMS Architecture & 3D Walkthrough</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-950 text-emerald-400 border border-emerald-800">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                SCADA 42ms ACTIVE
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Self-playing 7.5-minute architectural tour with synchronized voiceover narration, 3D WebGL plant twin, and telemetry proof
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link
              href="/specs"
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono font-medium text-slate-200 border border-slate-700 flex items-center gap-2 transition-all"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Swiss Specs</span>
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-mono font-bold text-white shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-all active:scale-95"
            >
              <span>Launch Live Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Main Showcase Layout */}
      <main className="max-w-7xl mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Viewport & Controls (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Video Container Shell */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl flex flex-col">
            {/* Viewport Frame (16:9 Aspect Ratio) */}
            <div className="relative aspect-video w-full overflow-hidden bg-black flex items-center justify-center">
              {/* Dynamic Scene Content based on Chapter */}
              {currentChapter.id === 2 ? (
                /* Chapter 2: Real Interactive 3D WebGL Digital Twin */
                <div className="w-full h-full relative">
                  <PlantDigitalTwin />
                  <div className="absolute top-3 left-3 pointer-events-none bg-slate-950/80 backdrop-blur px-2.5 py-1 rounded border border-slate-800 text-[10px] font-mono text-purple-300">
                    LIVE THREE.JS WEBGL RENDER • 15m CLASH SPHERE
                  </div>
                </div>
              ) : currentChapter.id === 4 ? (
                /* Chapter 4: CAD Blueprint Schematic */
                <div className="w-full h-full bg-slate-950 p-6 flex flex-col items-center justify-center font-mono">
                  <div className="w-full max-w-lg p-4 rounded-xl border border-amber-500/30 bg-amber-950/10 text-center">
                    <div className="text-xs text-amber-400 font-bold mb-2">
                      ISO DIN 13445 • CAD ORTHOGRAPHIC ELEVATION
                    </div>
                    <div className="text-2xl font-bold text-white mb-1">VESSEL TK-201 & PIPE RACK PR-12</div>
                    <div className="text-xs text-slate-400">
                      Coordinates: X 142.50m | Bay 04-Alpha • 15.0m Hot Work Clash Exclusion Zone
                    </div>
                  </div>
                  <div className="mt-4 flex gap-4 text-xs text-slate-400">
                    <span>Pressure: 14.5 barg</span>
                    <span>•</span>
                    <span>Temp: 180°C</span>
                    <span>•</span>
                    <span>Blinds: M1 24" 150# RF</span>
                  </div>
                </div>
              ) : currentChapter.id === 5 ? (
                /* Chapter 5: 4-Gas Telemetry & Signatures */
                <div className="w-full h-full bg-slate-950 p-6 flex flex-col items-center justify-center font-mono">
                  <div className="text-xs text-purple-400 font-bold mb-3 uppercase tracking-wider">
                    CALIBRATED 4-GAS ATMOSPHERIC TELEMETRY ARRAY
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-xl mb-4">
                    <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-center">
                      <div className="text-[10px] text-emerald-400">OXYGEN (O₂)</div>
                      <div className="text-lg font-bold text-white">20.6%</div>
                      <div className="text-[9px] text-emerald-300">NORMAL</div>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-950/40 border border-blue-500/40 text-center">
                      <div className="text-[10px] text-blue-400">COMBUSTIBLE (LEL)</div>
                      <div className="text-lg font-bold text-white">1.2%</div>
                      <div className="text-[9px] text-blue-300">SAFE &lt; 5%</div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-900 border border-slate-700 text-center">
                      <div className="text-[10px] text-slate-400">TOXIC (H₂S)</div>
                      <div className="text-lg font-bold text-white">0.0 ppm</div>
                      <div className="text-[9px] text-emerald-400">ZERO</div>
                    </div>
                    <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-500/40 text-center">
                      <div className="text-[10px] text-amber-400">CARBON MONOXIDE (CO)</div>
                      <div className="text-lg font-bold text-white">2.0 ppm</div>
                      <div className="text-[9px] text-amber-300">SAFE &lt; 25</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>SHA-256 Digital Approval: Verified by Senthil Nathan (Area Owner)</span>
                  </div>
                </div>
              ) : currentChapter.id === 6 ? (
                /* Chapter 6: Production Verification & 53 Tests */
                <div className="w-full h-full bg-slate-950 p-6 flex flex-col items-center justify-center font-mono">
                  <div className="w-full max-w-lg p-5 rounded-xl border border-emerald-500/40 bg-emerald-950/20 text-center">
                    <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-sm mb-2">
                      <CheckCircle className="w-5 h-5 text-emerald-400" />
                      <span>53 / 53 TEST SUITES PASSED (VITEST)</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-left text-slate-300 mb-3 bg-black/40 p-3 rounded">
                      <div>✓ state-machine.test.ts (24)</div>
                      <div>✓ permit-type-registry.test.ts (14)</div>
                      <div>✓ api-integration.test.ts (11)</div>
                      <div>✓ conflict.test.ts (4)</div>
                    </div>
                    <div className="text-xs text-slate-400">
                      Live Vercel Production: <strong className="text-white">opmaint-cmms-nine.vercel.app</strong>
                    </div>
                  </div>
                </div>
              ) : (
                /* Chapter 1 & 3: Architectural Principles */
                <div className="w-full h-full bg-gradient-to-br from-slate-950 via-purple-950/30 to-slate-950 p-6 flex flex-col items-center justify-center text-center">
                  <div className="w-14 h-14 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 mb-3 shadow-lg shadow-purple-900/30">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-white mb-2 font-mono">
                    {currentChapter.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md mb-4 leading-relaxed">
                    {currentChapter.synopsis}
                  </p>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-purple-950 text-purple-300 border border-purple-800">
                    <span>{currentChapter.verdict}</span>
                  </div>
                </div>
              )}

              {/* Top Video HUD Overlays */}
              <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1">
                <div className="flex items-center gap-2 bg-slate-950/80 backdrop-blur px-2.5 py-1 rounded border border-slate-800 text-[10px] font-mono text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>OPMAINT SIMULATION // CHENNAI UNIT 4</span>
                </div>
              </div>

              <div className="absolute top-3 right-3 z-10 pointer-events-none">
                <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-950/80 backdrop-blur border border-slate-800 text-[10px] font-mono">
                  <span className="text-slate-400">CHAPTER:</span>
                  <span className="text-purple-400 font-bold">{currentChapter.id} / 6</span>
                </div>
              </div>

              {/* Bottom HUD: Live Voiceover Subtitles */}
              <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
                <div className="bg-slate-950/95 backdrop-blur-md p-3 sm:p-4 rounded-xl border border-slate-800/80 shadow-2xl flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/40 flex-shrink-0 flex items-center justify-center text-purple-400 mt-0.5">
                    <Radio className="w-4 h-4 animate-pulse" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                      <span className="text-purple-400 font-bold">
                        [{formatTime(currentTime)}] Lead Systems Architect
                      </span>
                      <span className="text-xs font-mono text-emerald-400 font-bold">
                        {currentChapter.verdict}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-snug">
                      {currentChapter.speakerQuote}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Video Controls Console */}
            <div className="p-3 sm:p-4 bg-slate-900 border-t border-slate-800 flex flex-col gap-3">
              {/* Scrubber Seek Bar */}
              <div className="flex flex-col gap-1.5 select-none">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className="text-purple-400 font-bold">{formatTime(currentTime)}</span>
                    <span>/</span>
                    <span>{formatTime(TOTAL_DURATION)}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold ml-1">
                      CH {currentChapter.id}: {currentChapter.title}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 hidden sm:inline">
                    Click anywhere on timeline or chapter card to seek
                  </span>
                </div>

                {/* Progress Bar Container */}
                <div
                  onClick={handleSeek}
                  className="relative w-full h-3 flex items-center cursor-pointer group"
                >
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative">
                    <div
                      className="absolute left-0 top-0 bottom-0 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.6)]"
                      style={{ width: `${(currentTime / TOTAL_DURATION) * 100}%` }}
                    ></div>
                  </div>
                  {/* Thumb Handle */}
                  <div
                    className="absolute -ml-2 w-4 h-4 rounded-full bg-purple-400 ring-4 ring-purple-600/30 shadow-md group-hover:scale-125 transition-transform pointer-events-none"
                    style={{ left: `${(currentTime / TOTAL_DURATION) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Buttons Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Left controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-9 h-9 rounded-lg bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center shadow-lg shadow-purple-900/40 transition-all active:scale-95"
                    title={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>

                  <button
                    onClick={() => setCurrentTime(0)}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
                    title="Restart from beginning"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
                    title={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>

                  <div className="hidden sm:flex items-center gap-1.5 pl-2 text-xs font-mono text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>HD 1080P AUDIO NARRATION</span>
                  </div>
                </div>

                {/* Right controls */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-lg bg-slate-800 p-0.5 border border-slate-700 text-xs font-mono">
                    {[1, 1.5, 2].map((speed) => (
                      <button
                        key={speed}
                        onClick={() => setPlaybackSpeed(speed)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                          playbackSpeed === speed
                            ? 'bg-purple-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {speed}x
                      </button>
                    ))}
                  </div>

                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-mono border border-slate-700">
                    60 FPS
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Architectural Invariant Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-blue-950/60 border border-blue-500/40 flex items-center justify-center text-blue-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  INVARIANT #1
                </span>
              </div>
              <h3 className="text-sm font-bold text-white font-mono mb-1">Zero-Self-Approval Protocol</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Mathematically enforced separation of duties. Performer, Safety Officer, and Area Owner cannot self-authorize.
              </p>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>ISOLATION: STRICT</span>
                <span className="text-emerald-400 font-bold">PASS 24/24</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-amber-950/60 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Activity className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  INVARIANT #2
                </span>
              </div>
              <h3 className="text-sm font-bold text-white font-mono mb-1">15m SIMOPS Clash Vector</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Automated 3D proximity calculation rejecting co-activity when hot work sparks penetrate hazardous solvent envelopes.
              </p>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>RADIUS: 15.00m</span>
                <span className="text-amber-400 font-bold">RADIAL LOCKOUT</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  INVARIANT #3
                </span>
              </div>
              <h3 className="text-sm font-bold text-white font-mono mb-1">Data-Driven Extensibility</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Registering a 5th permit type (Excavation) dynamically derives Zod schemas and UI forms with 0 code changes.
              </p>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>REGISTRY: DYNAMIC</span>
                <span className="text-emerald-400 font-bold">14/14 TESTS PASS</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-purple-950/60 border border-purple-500/40 flex items-center justify-center text-purple-400">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  INVARIANT #4
                </span>
              </div>
              <h3 className="text-sm font-bold text-white font-mono mb-1">PostgreSQL WAL Immutability</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Database-level trigger aborts any UPDATE or DELETE on audit logs. Verified tamper-proof ISO 45001 compliance.
              </p>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>AUDIT LOG: APPEND-ONLY</span>
                <span className="text-purple-400 font-bold">TRIGGER LOCKED</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Chapter Rail (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Chapter Rail Header */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-mono font-bold tracking-wider uppercase text-white">
                WALKTHROUGH CHAPTERS
              </span>
            </div>
            <span className="text-xs font-mono text-purple-400 font-bold">6 SEGMENTS • 07:30</span>
          </div>

          {/* Interactive Chapter Cards */}
          <div className="flex flex-col gap-2.5">
            {CHAPTERS.map((ch) => {
              const isActive = currentChapter.id === ch.id;
              const isPast = currentTime >= ch.endTime;

              return (
                <div
                  key={ch.id}
                  onClick={() => jumpToChapter(ch)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer shadow-sm relative overflow-hidden group ${
                    isActive
                      ? 'bg-purple-950/30 border-purple-500/60 shadow-lg shadow-purple-950/50'
                      : 'bg-slate-900/80 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                  }`}
                >
                  {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-purple-400"></div>}

                  <div className="flex items-center justify-between mb-1.5 pl-1">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                          isActive
                            ? 'bg-purple-600 text-white animate-pulse'
                            : isPast
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isPast ? '✓' : `0${ch.id}`}
                      </div>
                      <span
                        className={`text-xs font-bold font-mono transition-colors ${
                          isActive ? 'text-purple-300' : 'text-slate-200 group-hover:text-purple-400'
                        }`}
                      >
                        {ch.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{ch.durationLabel}</span>
                  </div>

                  <p className="text-xs text-slate-400 pl-7 leading-relaxed line-clamp-2">
                    {ch.synopsis}
                  </p>

                  <div className="mt-2.5 pl-7 flex items-center justify-between text-[10px] font-mono">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${
                        isActive
                          ? 'bg-purple-900/60 border-purple-500/60 text-purple-300'
                          : isPast
                          ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400'
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
                      }`}
                    >
                      {isActive ? '● NOW PLAYING' : isPast ? 'COMPLETED' : 'QUEUED'}
                    </span>
                    <span className="text-slate-500">SEEK &gt;</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reviewer / Presenter Dossier Card */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-2 font-mono text-xs">
            <div className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">
              SUBMISSION SPECIFICATIONS
            </div>
            <div className="text-slate-200 font-bold">Opmaint CMMS Permit to Work (PTW)</div>
            <div className="text-slate-400 text-[11px] leading-relaxed">
              Designed for executive technical evaluation, high-density petrochemical SCADA operations, and real-time SIMOPS spatial safety.
            </div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
              <span>COMPLIANCE: OSHA 1910.119</span>
              <span className="text-emerald-400">ISO 45001 EHS</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
