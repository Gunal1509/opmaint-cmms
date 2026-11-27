'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type IndustrialTheme =
  | 'amethyst'
  | 'crimson'
  | 'toxic'
  | 'stealth'
  | 'teal'
  | 'amber'
  | 'cobalt'
  | 'orange'
  | 'daylight'
  | 'emerald';

export interface ThemeOption {
  id: IndustrialTheme;
  name: string;
  tagline: string;
  primaryColor: string;
  bgColor: string;
  borderColor: string;
  badge: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'amethyst',
    name: 'Royal Amethyst',
    tagline: 'Linear & Vercel Modern Dark SaaS Violet',
    primaryColor: '#8B5CF6',
    bgColor: '#0B0914',
    borderColor: '#8B5CF6',
    badge: 'POPULAR',
  },
  {
    id: 'crimson',
    name: 'Crimson Hazard',
    tagline: 'Emergency Stop-Work & Fire Rescue Red Alert',
    primaryColor: '#EF4444',
    bgColor: '#0E0809',
    borderColor: '#EF4444',
    badge: 'CRITICAL',
  },
  {
    id: 'toxic',
    name: 'Toxic Lime',
    tagline: 'Cyberpunk & Biohazard Neon Acid Glow',
    primaryColor: '#84CC16',
    bgColor: '#080A06',
    borderColor: '#A3E635',
    badge: 'NEON',
  },
  {
    id: 'stealth',
    name: 'Stealth Titanium',
    tagline: 'Monochrome Tesla Minimalist Pitch Black',
    primaryColor: '#F8FAFC',
    bgColor: '#000000',
    borderColor: '#E2E8F0',
    badge: 'STEALTH',
  },
  {
    id: 'teal',
    name: 'Matrix Petrol',
    tagline: 'Deep Ocean Cyan & Aquamarine Refinery',
    primaryColor: '#06B6D4',
    bgColor: '#041217',
    borderColor: '#22D3EE',
    badge: 'PETROL',
  },
  {
    id: 'amber',
    name: 'Safety Amber',
    tagline: 'Caterpillar CAT Heavy Industrial Machinery',
    primaryColor: '#F59E0B',
    bgColor: '#0D0F12',
    borderColor: '#F59E0B',
    badge: 'HIGH-VIS',
  },
  {
    id: 'cobalt',
    name: 'Steel Cobalt',
    tagline: 'Offshore & High-Tech Chemical Plant',
    primaryColor: '#0284C7',
    bgColor: '#080C14',
    borderColor: '#38BDF8',
    badge: 'OFFSHORE',
  },
  {
    id: 'orange',
    name: 'Safety Orange',
    tagline: 'International Hazard & Warning Alert',
    primaryColor: '#EA580C',
    bgColor: '#0C0D10',
    borderColor: '#FB923C',
    badge: 'HAZARD',
  },
  {
    id: 'daylight',
    name: 'Daylight Plant',
    tagline: 'High-Contrast Clean White for Sunlit Facilities',
    primaryColor: '#2563EB',
    bgColor: '#F1F5F9',
    borderColor: '#2563EB',
    badge: 'DAYLIGHT',
  },
  {
    id: 'emerald',
    name: 'Safety Emerald',
    tagline: 'Classic OSHA Green & Environmental Safety',
    primaryColor: '#10B981',
    bgColor: '#0F172A',
    borderColor: '#10B981',
    badge: 'OSHA',
  },
];

interface ThemeContextType {
  theme: IndustrialTheme;
  setTheme: (theme: IndustrialTheme) => void;
  options: ThemeOption[];
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'amethyst',
  setTheme: () => {},
  options: THEME_OPTIONS,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<IndustrialTheme>('amethyst');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('opmaint-ptw-theme') as IndustrialTheme | null;
      if (saved && THEME_OPTIONS.some((t) => t.id === saved)) {
        setThemeState(saved);
        applyTheme(saved);
      } else {
        // Default to stunning Royal Amethyst
        setThemeState('amethyst');
        applyTheme('amethyst');
      }
    } catch {
      applyTheme('amethyst');
    }
    setMounted(true);
  }, []);

  const applyTheme = (newTheme: IndustrialTheme) => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.setAttribute('data-theme', newTheme);
      if (newTheme === 'daylight') {
        root.classList.remove('dark');
        root.classList.add('light');
      } else {
        root.classList.remove('light');
        root.classList.add('dark');
      }
    }
  };

  const setTheme = (newTheme: IndustrialTheme) => {
    setThemeState(newTheme);
    applyTheme(newTheme);
    try {
      localStorage.setItem('opmaint-ptw-theme', newTheme);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, options: THEME_OPTIONS }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
