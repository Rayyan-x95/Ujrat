import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  FileSignature,
  FileText,
  LockKeyhole,
  QrCode,
  LockOpen,
} from 'lucide-react';
import { Reveal } from '../MotionPrimitives';
import {
  SectionPill,
  CardMeadowEdge,
} from './SectionPrimitives';

const PORTAL_TABS = ['Proposal', 'Agreement', 'Invoice', 'Files'] as const;

export function PortalStorySection() {
  const [portalTabIdx, setPortalTabIdx] = useState<number>(2);

  return (
    <>
        <section id="portal-preview" className="scroll-mt-20 border-t border-[#EAECEF] bg-white py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:px-8 lg:grid-cols-12 lg:items-center lg:gap-14">
            <Reveal className="lg:col-span-5">
              <SectionPill>Client Portal</SectionPill>
              <h2 className="font-editorial mt-5 mb-0 text-[34px] sm:text-[42px] leading-[1.04] tracking-[-0.035em] text-[#0F172A]">
                One private link for the details clients need.
              </h2>
              <p className="mt-4 mb-0 text-[14px] leading-[1.65] text-[#4B5563]">
                Give every client a clean project portal for proposals, agreements, GST invoices, and file handoffs—with zero account signups required.
              </p>

              <ul className="mt-6 space-y-3 p-0 text-[13.5px] text-[#111827]">
                {[
                  'Approve proposals and record agreement acceptance',
                  'Inspect line-item GST splits and pay via direct UPI',
                  'Release final deliverables automatically after payment',
                ].map((bullet) => (
                  <li key={bullet} className="flex list-none items-center gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] bg-primary-subtle text-primary">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <Link
                to="/features/"
                className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
              >
                Explore the workspace <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Reveal>

            <Reveal delayMs={80} className="lg:col-span-7">
              <div className="bento-cobalt-card p-5 pb-12 sm:p-8 sm:pb-16">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-14 -right-14 h-52 w-52 rounded-full border border-white/15"
                />
                <CardMeadowEdge heightClass="h-44 sm:h-52" />

                <div className="relative z-10 overflow-hidden rounded-[6px] border border-white/30 bg-white text-[#111827] shadow-[0_24px_48px_-12px_rgba(3,14,62,0.52)]">
                  <div className="flex items-center justify-between border-b border-[#EAECEF] bg-[#FAFBFD] px-4 py-3 sm:px-5">
                    <div>
                      <p className="m-0 text-[12.5px] font-semibold text-[#111827]">Kaya Studio</p>
                      <p className="m-0 font-mono text-[10.5px] text-[#6B7280]">Example client portal</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#15803D]">
                      <LockKeyhole className="h-3 w-3" aria-hidden="true" /> Private link
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-4 border-b border-[#EAECEF] bg-white px-2 sm:px-4"
                    role="group"
                    aria-label="Choose a client portal preview"
                  >
                    {PORTAL_TABS.map((label, i) => {
                      const active = portalTabIdx === i;
                      return (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setPortalTabIdx(i)}
                          className={`min-h-10 border-b-2 px-1 py-2.5 text-center text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-primary text-primary'
                              : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-5 sm:p-6">
                    {portalTabIdx === 0 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="m-0 font-mono text-[10.5px] text-[#6B7280]">Example proposal</p>
                            <p className="mt-1 mb-0 text-[14px] font-semibold text-[#111827]">
                              Web design &amp; development
                            </p>
                          </div>
                          <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#15803D]">
                            Approved
                          </span>
                        </div>
                        <div className="space-y-1.5 rounded-[5px] border border-[#EAECEF] bg-[#FAFBFD] p-3.5 text-[12px] text-[#4B5563]">
                          <div className="flex justify-between">
                            <span>Deliverables</span>
                            <span className="tabular-amount font-medium text-[#111827]">3 milestones</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Approved budget</span>
                            <span className="tabular-amount font-semibold text-[#111827]">₹35,000 + GST</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {portalTabIdx === 1 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="m-0 font-mono text-[10.5px] text-[#6B7280]">Example agreement</p>
                            <p className="mt-1 mb-0 text-[14px] font-semibold text-[#111827]">
                              Scope &amp; IP transfer terms
                            </p>
                          </div>
                          <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-primary">
                            Signed
                          </span>
                        </div>
                        <div className="space-y-1.5 rounded-[5px] border border-[#EAECEF] bg-[#FAFBFD] p-3.5 text-[12px]">
                          <div className="flex items-center gap-1.5 font-medium text-[#111827]">
                            <FileSignature className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            Acceptance trail recorded
                          </div>
                          <p className="m-0 text-[12px] leading-relaxed text-[#4B5563]">
                            The client’s acceptance details are recorded with the agreement.
                          </p>
                        </div>
                      </div>
                    )}

                    {portalTabIdx === 2 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="m-0 font-mono text-[10.5px] text-[#6B7280]">
                              Example invoice · UJ-0268
                            </p>
                            <p className="mt-1 mb-0 text-[14px] font-semibold text-[#111827]">
                              Web design &amp; development
                            </p>
                          </div>
                          <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#B45309]">
                            Payment due
                          </span>
                        </div>
                        <div className="flex items-end justify-between rounded-[5px] border border-[#EAECEF] bg-[#FAFBFD] p-4">
                          <span className="text-[12px] text-[#4B5563]">Amount due</span>
                          <span className="tabular-amount text-[24px] font-semibold text-[#111827]">
                            ₹41,300
                          </span>
                        </div>
                        <Link
                          to="/upi/"
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-[#0B0E14] px-3 text-[12px] font-semibold text-white hover:bg-[#1E2532] transition-colors"
                        >
                          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                          See direct UPI payment flow
                        </Link>
                      </div>
                    )}

                    {portalTabIdx === 3 && (
                      <div className="space-y-4 animate-fade-in">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="m-0 font-mono text-[10.5px] text-[#6B7280]">
                              Shared files · Example
                            </p>
                            <p className="mt-1 mb-0 text-[14px] font-semibold text-[#111827]">
                              Final handoff package
                            </p>
                          </div>
                          <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#B45309]">
                            Invoice-gated
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-[5px] border border-[#EAECEF] bg-[#FAFBFD] p-3.5 text-[12px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                            <span className="truncate font-mono text-[#111827]">brand-kit-v2.zip</span>
                          </div>
                          <span className="inline-flex max-w-[52%] items-center gap-1 text-[11px] font-semibold text-[#4B5563] shrink-0">
                            <LockOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
                            When paid
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
    </>
  );
}

