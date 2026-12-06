import React from 'react';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { Check } from 'lucide-react';

const PANEL_POINTS = [
  'GST invoices — CGST, SGST & IGST handled',
  '0% commission payouts, direct to your UPI VPA',
  'Contracts with a tamper-evident acceptance trail',
];

const PANEL_STATS = [
  { value: '₹0', label: 'Gateway commission' },
  { value: 'SAC 998314', label: 'Pre-configured codes' },
  { value: 'RLS', label: 'Workspace-isolated data' },
];

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="grid min-h-screen bg-background lg:grid-cols-2">
    {/* Brand panel (desktop) */}
    {/* Pinned dark surface: --foreground inverts in dark mode, which would turn
        this brand panel into a white slab beside the dark form. */}
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-neutral-950 p-10 text-white lg:flex xl:p-14">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white p-1.5">
          <img src="/favicon.svg" alt="" className="h-full w-full object-contain" />
        </span>
        <span className="font-display text-xl font-bold tracking-tight">Ujrat</span>
      </div>

      <div className="max-w-md space-y-8">
        <div className="space-y-4">
          <h2 className="font-display text-4xl font-bold leading-[1.1] tracking-tight">
            Freelance billing, minus the friction.
          </h2>
          <p className="text-base leading-relaxed text-white/70">
            Clients, contracts, GST invoices, and zero-fee UPI payouts in one quiet workspace.
          </p>
        </div>
        <ul className="space-y-3 text-sm">
          {PANEL_POINTS.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-white">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-x-10 gap-y-4 border-t border-white/15 pt-6">
        {PANEL_STATS.map((stat) => (
          <div key={stat.label}>
            <p className="font-display text-lg font-bold m-0">{stat.value}</p>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-white/60 m-0">{stat.label}</p>
          </div>
        ))}
      </div>
    </aside>

    {/* Form panel */}
    <main className="flex items-center justify-center bg-surface/50 px-4 py-12 lg:bg-background">
      <div className="w-full max-w-[400px] space-y-8 animate-slide-up">
        <div className="flex justify-center lg:hidden">
          <UjratLogo showText size={42} />
        </div>
        <div className="rounded-xl border border-border bg-card shadow-sm p-6 md:p-8">
          {children}
        </div>
      </div>
    </main>
  </div>
);

export default AuthLayout;
