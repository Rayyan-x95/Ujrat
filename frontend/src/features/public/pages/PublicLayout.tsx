import React from 'react';
import {
  UniversalNavbar,
  PublicFooter,
} from '@/shared/ui/UniversalNavbar';
import {
  Layers,
} from 'lucide-react';

export const PublicLayout: React.FC<{
  children: React.ReactNode;
  activePath: string;
  header?: React.ReactNode;
}> = ({ children, activePath, header }) => {
  const hasCobaltHero = activePath !== '/404';
  return (
    <div className="ujrat-landing-page min-h-screen bg-white text-[#111827] flex flex-col justify-between selection:bg-primary-muted">
      <UniversalNavbar activePath={activePath} cobaltHero={hasCobaltHero} />

      <main className="flex-1 w-full">
        {header}
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          {children}
        </div>
      </main>

      <PublicFooter
        variant="public"
        tagline="Clients, projects, GST invoices and direct UPI payments in one workspace for independent professionals in India."
      />
    </div>
  );
};

// Shared full-bleed Cobalt + Editorial Newsreader + Compact Unchopped Meadow Horizon Hero
export const PublicHeader: React.FC<{
  eyebrow?: string;
  title: string;
  description?: string;
  cta?: React.ReactNode;
}> = ({ eyebrow, title, description, cta }) => (
  <section className="landing-hero-cobalt pt-[88px] sm:pt-[96px] pb-0">
    <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 text-center pb-3 sm:pb-5">
      {eyebrow && (
        <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0A247A]/35 px-3 py-1 text-[12px] font-medium text-white/95">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-primary">
            <Layers className="h-3 w-3" aria-hidden="true" />
          </span>
          <span>{eyebrow}</span>
        </div>
      )}
      <h1 className="font-editorial mt-3.5 mb-0 text-[32px] sm:text-[42px] lg:text-[46px] font-normal tracking-[-0.035em] leading-[1.03] text-white">
        {title}
      </h1>
      {description && (
        <p className="mx-auto mt-2.5 mb-0 max-w-2xl text-[13.5px] sm:text-[14px] leading-[1.55] text-white/85">
          {description}
        </p>
      )}
      {cta && <div className="mt-4 flex flex-wrap items-center justify-center gap-3">{cta}</div>}
    </div>

    {/* Compact unchopped rolling sunlit meadow horizon */}
    <div className="relative -mt-6 sm:-mt-9">
      <img
        src="/landing-meadow.webp"
        alt=""
        aria-hidden="true"
        width={1440}
        height={480}
        fetchPriority="high"
        decoding="async"
        className="meadow-top-fade pointer-events-none block h-[125px] sm:h-[165px] lg:h-[185px] w-full object-cover sm:object-fill object-bottom select-none"
      />
    </div>
  </section>
);

// 1. Privacy Policy Page
