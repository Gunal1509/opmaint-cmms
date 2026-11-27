---
name: Opmaint PTW Industrial Design System
description: High-contrast, sunlight-readable safety telemetry design system for continuous industrial plants
colors:
  primary: "#16a34a"
  primary-hover: "#22c55e"
  accent: "#dc2626"
  background: "#0f172a"
  card: "#111827"
  border: "#334155"
  foreground: "#f8fafc"
  muted: "#1e293b"
  muted-foreground: "#94a3b8"
  status-active: "#16a34a"
  status-pending: "#d97706"
  status-approved: "#2563eb"
  status-suspended: "#dc2626"
  status-expired: "#ea580c"
  status-closed: "#475569"
  theme-amethyst: "#8b5cf6"
  theme-crimson: "#ef4444"
  theme-toxic: "#84cc16"
  theme-amber: "#f59e0b"
  theme-cobalt: "#0284c7"
  theme-orange: "#ea580c"
  theme-teal: "#06b6d4"
  theme-daylight: "#2563eb"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.2
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 600
  micro:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "10px"
    fontWeight: 700
  mono:
    fontFamily: "Fira Code, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 700
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "12px 20px"
  button-destructive:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "12px 20px"
---

## Overview

The Opmaint PTW design language is built for high-stakes industrial operations in manufacturing plants, oil refineries, and chemical facilities. It prioritizes instant cognitive scanability, zero ambiguity, and physical glove-wearing usability under harsh outdoor sunlight.

## Colors

- **Background & Card Surfaces:** Deep midnight slate (`#0F172A` / `#111827`) provides high contrast and eliminates visual glare.
- **Safety Green (`#16A34A`):** Indicates active, verified, or authorized safe states.
- **Warning Amber (`#D97706`):** Indicates pending multi-role approvals or permits expiring in $< 2\text{ hours}$.
- **Hazard Red (`#DC2626`):** Reserved strictly for immediate stop-work orders, suspensions, and mandatory rejections.
- **Operational Blue (`#2563EB`):** Indicates approved permits awaiting scheduled start times.
- **Muted Slate (`#64748B` / `#94A3B8`):** Low-priority metadata and draft status indicators.

## Typography

- **UI Sans:** Clean, highly legible sans-serif for descriptions, labels, and instructional microcopy.
- **Tabular Monospace:** Fira Code / JetBrains Mono for gas test telemetry (LEL %, $\text{O}_2$ %, $\text{H}_2\text{S}$ ppm), equipment asset tags (`TAG-PR-12`, `TAG-P-301A`), permit serial numbers, and live countdown timers.

## Layout

- **Mobile-First Touch Architecture:** Minimum 48px tap targets on all actionable buttons to ensure reliable thumb interaction when holding a phone with work gloves.
- **Sticky Action Anchoring:** Safety-critical actions (Sign & Approve, Suspend, Resume, Close) stay anchored to a sticky bottom bar on mobile viewports.
- **Responsive Density:** Industrial density on desktop dashboards; single-column clear hierarchy on mobile walk-arounds.

## Elevation & Depth

- Restrained elevation: Subtle 1px borders (`#334155`) with high contrast card backgrounds (`#111827`) rather than heavy decorative drop shadows that wash out outdoors.
- Glowing pulse animations reserved strictly for `ACTIVE` work in progress and `SUSPENDED` emergency stop-work orders.

## Shapes

- Functional, compact border radii (6px to 12px) reinforcing an engineered, disciplined industrial aesthetic.
- Pill tags for status badges and role identification indicators.

## Components

- **PermitBadge:** Solid background with icon + label + pulsing live dot (never color alone; accessible for color-deficient users).
- **ActiveCountdown:** Live millisecond-accurate timer showing remaining validity window.
- **SignaturePad:** Canvas-drawn sign-off pad capturing authenticated digital sign-offs.
- **AuditTimeline:** Plain-English safety narrative showing who authorized what and when.

## Do's and Don'ts

- **DO:**
  - Enforce minimum 48px touch targets on primary actions.
  - Pair every status color with a distinct icon and explicit uppercase label.
  - Display gas readings and equipment tags in monospace typography.
  - Keep life-critical action buttons visible without scrolling.
- **DON'T:**
  - Never use decorative pastel low-contrast text.
  - Never hide safety rejection or suspension reasons inside collapsed accordions.
  - Never use playful emojis in industrial safety compliance workflows.
  - Never allow ambiguous or unconfirmed permit states.
