import React from 'react';
import { Layers } from 'lucide-react';

export function SectionPill({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F5F6F8] px-3 py-1 text-[12px] font-semibold text-[#111827]">
      <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#111827] text-white">
        <Layers className="h-3 w-3" aria-hidden="true" />
      </span>
      <span>{children}</span>
    </div>
  );
}

export function CardMeadowEdge({ heightClass = 'h-48 sm:h-56' }: { heightClass?: string }) {
  return (
    <>
      <img
        src="/landing-meadow.webp"
        alt=""
        aria-hidden="true"
        width={1440}
        height={480}
        loading="lazy"
        decoding="async"
        className={`meadow-top-fade pointer-events-none absolute inset-x-0 bottom-0 w-full ${heightClass} object-cover sm:object-fill object-bottom select-none`}
      />
      <div
        aria-hidden="true"
        className="progressive-blur-bottom pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-36 bg-gradient-to-t from-[#071B04]/92 via-[#0D2E07]/60 to-transparent"
      />
    </>
  );
}
