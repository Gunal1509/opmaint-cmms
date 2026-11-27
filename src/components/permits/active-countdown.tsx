'use client';

import React, { useEffect, useState } from 'react';
import { Timer, AlertOctagon } from 'lucide-react';

interface ActiveCountdownProps {
  plannedEnd: string | Date;
  status: string;
}

export function ActiveCountdown({ plannedEnd, status }: ActiveCountdownProps) {
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
    expired: boolean;
    expiringSoon: boolean;
  }>({ hours: 0, minutes: 0, seconds: 0, expired: false, expiringSoon: false });

  useEffect(() => {
    function calculate() {
      const now = Date.now();
      const end = new Date(plannedEnd).getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, expired: true, expiringSoon: false });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      const expiringSoon = diff <= 2 * 60 * 60 * 1000;

      setTimeLeft({ hours, minutes, seconds, expired: false, expiringSoon });
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [plannedEnd]);

  if (status !== 'ACTIVE' && status !== 'SUSPENDED') {
    return null;
  }

  if (timeLeft.expired) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-950/80 border border-rose-700 text-rose-300 font-mono text-xs font-bold animate-pulse">
        <AlertOctagon className="w-4 h-4 text-rose-400" />
        <span>VALIDITY WINDOW ELAPSED</span>
      </div>
    );
  }

  const colorClass = timeLeft.expiringSoon
    ? 'bg-amber-950/80 border-amber-600 text-amber-300'
    : 'bg-emerald-950/80 border-emerald-700 text-emerald-300';

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded border font-mono text-xs font-bold ${colorClass}`}>
      <Timer className="w-4 h-4 animate-spin-slow" />
      <span>
        {timeLeft.expiringSoon ? 'EXPIRING SOON: ' : 'REMAINING: '}
        {String(timeLeft.hours).padStart(2, '0')}:
        {String(timeLeft.minutes).padStart(2, '0')}:
        {String(timeLeft.seconds).padStart(2, '0')}
      </span>
    </div>
  );
}
