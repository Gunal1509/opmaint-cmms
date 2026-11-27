'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Palette, Check, ChevronDown } from 'lucide-react';
import { useTheme, THEME_OPTIONS, IndustrialTheme } from './theme-context';

export function ThemeSwitcher({ variant = 'dropdown' }: { variant?: 'dropdown' | 'inline' }) {
  const { theme, setTheme, options } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption = options.find((o) => o.id === theme) || options[0];

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (variant === 'inline') {
    return (
      <div className="w-full space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-purple-400" />
            <span>Industrial Theme & Palette:</span>
          </span>
          <span className="text-[10px] font-mono text-purple-400 font-bold">
            Active: {activeOption.name}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {options.map((opt) => {
            const isSelected = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                  isSelected
                    ? 'bg-slate-800 text-white shadow-lg border-purple-400 scale-105 ring-1 ring-purple-400/50'
                    : 'bg-slate-950/70 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'
                }`}
                title={opt.tagline}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                  style={{ backgroundColor: opt.primaryColor }}
                />
                <span>{opt.name}</span>
                {isSelected && <Check className="w-3 h-3 text-purple-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 text-xs font-semibold text-slate-200 transition-all shadow-sm"
        title="Change Industrial Color Theme"
      >
        <span
          className="w-3 h-3 rounded-full shrink-0 ring-1 ring-white/20"
          style={{ backgroundColor: activeOption.primaryColor }}
        />
        <span className="hidden sm:inline font-mono">{activeOption.name}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 max-h-96 overflow-y-auto rounded-xl bg-slate-900 border border-slate-700 p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 space-y-1">
          <div className="px-2.5 py-1.5 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
            <span className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-purple-400" />
              <span>Plant Color Theme (10)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">Live Switch</span>
          </div>

          <div className="space-y-1 pt-1">
            {options.map((opt) => {
              const isSelected = opt.id === theme;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTheme(opt.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition-all ${
                    isSelected
                      ? 'bg-slate-800/90 text-white border border-slate-700 shadow-sm'
                      : 'hover:bg-slate-800/50 text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 mt-0.5 shadow-sm"
                    style={{ backgroundColor: opt.primaryColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold leading-tight truncate">{opt.name}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-bold border border-slate-700/60">
                        {opt.badge}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate mt-0.5">{opt.tagline}</p>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
