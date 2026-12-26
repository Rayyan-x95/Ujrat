import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { UjratLogo } from '@/shared/ui/UjratLogo';

const CURRENT_YEAR = new Date().getFullYear();

const BENEFITS = [
  'Projects, proposals and agreements in one place',
  'CGST and SGST or IGST shown on each invoice',
  'Private client links without another account',
];

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="auth-flow-layout grid min-h-[100dvh] w-full bg-background lg:grid-cols-2">
    <aside className="auth-flow-brand relative hidden overflow-hidden border-r border-border bg-surface px-10 py-6 text-foreground lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-9">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-dot-grid opacity-55"
        style={{
          maskImage: 'radial-gradient(ellipse 90% 80% at 35% 45%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 80% at 35% 45%, #000 30%, transparent 100%)',
        }}
      />
      <div className="relative z-10 flex items-center justify-between gap-4">
        <Link to="/" className="inline-flex items-center" aria-label="Back to Ujrat home">
          <UjratLogo size={26} showText forceDark />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-[3px] border border-white/35 bg-transparent px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>
      </div>

      <div className="relative z-10 my-auto max-w-[500px] py-4 xl:py-8">
        <p className="auth-flow-kicker mb-2.5 flex items-center gap-2 font-mono text-[12px] font-semibold text-primary">
          <span className="h-px w-4 bg-white/65" aria-hidden="true" />
          Ujrat workspace
        </p>
        <h2 className="m-0 max-w-[460px] font-display text-[36px] font-bold leading-[1.08] tracking-[-0.032em] text-foreground xl:text-[42px]">
          More time for the work. Less time chasing it.
        </h2>
        <p className="auth-flow-copy mb-0 mt-3 max-w-[420px] text-[14px] leading-[1.55] text-muted-foreground">
          Manage client work, issue clear GST invoices and keep payment records together.
        </p>

        <div className="mt-5 xl:mt-7 bezel-outer">
          <div className="bezel-inner overflow-hidden">
            <div className="flex items-start justify-between gap-4 px-4.5 py-3.5 xl:px-5 xl:py-4">
              <div>
                <p className="m-0 font-mono text-[11px] font-medium text-muted-foreground">
                  Invoice UJ-0268 · Kaya Studio
                </p>
                <p className="mb-0 mt-1.5 tabular-amount text-[26px] xl:text-[28px] font-semibold tracking-[-0.03em] text-foreground">
                  ₹41,300.00
                </p>
              </div>
              <span className="mt-1 rounded-full border border-primary/20 bg-primary-subtle px-2.5 py-1 text-[11.5px] font-semibold text-primary">
                Ready to pay
              </span>
            </div>
            <div className="flex justify-between border-t border-border-subtle bg-surface/50 px-4.5 py-2.5 text-[11.5px] xl:px-5">
              <span className="text-muted-foreground">Direct UPI</span>
              <span className="tabular-amount font-semibold text-success">₹0 Ujrat commission</span>
            </div>
          </div>
        </div>

        <ul className="auth-flow-benefits mt-5 xl:mt-6 space-y-2 p-0 text-[12.5px] xl:text-[13px] text-foreground">
          {BENEFITS.map((item) => (
            <li key={item} className="flex list-none items-center gap-2.5">
              <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md bg-success-subtle text-success">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 border-t border-white/25 pt-4 text-[11.5px] text-white/90">
        <span>Private client links. Your workspace stays yours.</span>
        <span className="font-mono">INR · GST · UPI</span>
      </div>

      {/* Real rolling sunlit meadow at the bottom of the cobalt brand panel */}
      <img
        src="/landing-meadow.webp"
        alt=""
        aria-hidden="true"
        width={1440}
        height={480}
        loading="lazy"
        decoding="async"
        className="meadow-top-fade pointer-events-none absolute inset-x-0 bottom-0 h-[195px] w-full object-cover object-bottom select-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#092105]/88 via-[#0E3308]/45 to-transparent"
      />
    </aside>

    <div className="auth-flow-panel flex min-h-[100dvh] flex-col justify-between bg-background bg-dot-grid px-4 py-3 sm:px-8 sm:py-4 xl:py-6">
      <header className="mx-auto flex w-full max-w-[440px] items-center justify-between gap-4 lg:max-w-none">
        <Link to="/" className="inline-flex items-center lg:hidden" aria-label="Ujrat home">
          <UjratLogo className="auth-flow-mobile-logo" showText size={24} forceDark />
        </Link>
        <span className="hidden font-mono text-[11px] text-muted-foreground lg:inline-flex">
          ujrat.ninety5.in
        </span>
        <Link
          to="/"
          className="text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground lg:hidden"
        >
          Home
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center py-4 sm:py-3">
        <div className="w-full max-w-[440px] animate-slide-up">
          <div className="auth-flow-card rounded-[8px] border border-[#E6E9EF] bg-white p-5 sm:px-7 sm:py-5.5 xl:p-7 shadow-[0_14px_40px_-14px_rgba(15,23,42,0.08)]">
            {children}
          </div>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-[440px] flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground lg:max-w-none">
        <span>© {CURRENT_YEAR} Ujrat</span>
        <div className="flex items-center gap-4">
          <Link to="/privacy/" className="hover:text-foreground">Privacy</Link>
          <Link to="/terms/" className="hover:text-foreground">Terms</Link>
          <Link to="/security/" className="hover:text-foreground">Security</Link>
        </div>
      </footer>
    </div>
  </div>
);

export default AuthLayout;
