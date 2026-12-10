import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  Check,
  FileSignature,
  FileText,
  IndianRupee,
  Layers,
  LockKeyhole,
  MoreVertical,
  MousePointer,
  Plus,
  QrCode,
  Search,
  LockOpen,
  Zap,
} from 'lucide-react';
import { useHasStoredSession } from '@/shared/hooks/useHasStoredSession';
import {
  JSONLD,
  getFAQSchema,
  getOrganizationSchema,
  getSoftwareApplicationSchema,
  getWebsiteSchema,
} from '@/shared/ui/JSONLD';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import { UniversalNavbar, PublicFooter } from '@/shared/ui/UniversalNavbar';
import { HeroShowcase } from '../components/HeroShowcase';
import { Reveal } from '../components/MotionPrimitives';

const faqs = [
  {
    q: 'What does Ujrat cost?',
    a: 'The core workspace is free, with no subscription fee or client and project limits. Direct UPI payments go to your linked bank account, so Ujrat does not take a payment gateway commission.',
  },
  {
    q: 'How does GST work on an invoice?',
    a: 'Ujrat uses your workspace state and the client’s place of supply to calculate the applicable GST split. For an intra-state supply it shows CGST and SGST; for an inter-state supply it shows IGST. Review your tax details before issuing an invoice.',
  },
  {
    q: 'Do clients need a Ujrat account?',
    a: 'No. You can share a private project link so clients can review a proposal, respond to a contract, see invoices, and access files without creating a Ujrat account.',
  },
  {
    q: 'How do clients pay an invoice?',
    a: 'Clients can scan a dynamic UPI QR code or open a UPI app link. Payment goes directly to the UPI ID you connect. Their bank determines when funds arrive. You can record and verify the payment reference in Ujrat.',
  },
  {
    q: 'Are Ujrat contract signatures Aadhaar eSign?',
    a: 'No. Ujrat records a client’s acceptance and signature details in the project workflow, but it does not issue Aadhaar eSign or a certifying-authority digital signature certificate.',
  },
];

const PORTAL_TABS = ['Proposal', 'Agreement', 'Invoice', 'Files'] as const;

function SectionPill({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F5F6F8] px-3 py-1 text-[12px] font-semibold text-[#111827]">
      <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#111827] text-white">
        <Layers className="h-3 w-3" aria-hidden="true" />
      </span>
      <span>{children}</span>
    </div>
  );
}

function CardMeadowEdge({ heightClass = 'h-48 sm:h-56' }: { heightClass?: string }) {
  return (
    <>
      <img
        src="/landing-meadow.webp"
        alt=""
        aria-hidden="true"
        className={`meadow-top-fade pointer-events-none absolute inset-x-0 bottom-0 w-full ${heightClass} object-cover sm:object-fill object-bottom select-none`}
      />
      <div
        aria-hidden="true"
        className="progressive-blur-bottom pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-36 bg-gradient-to-t from-[#071B04]/92 via-[#0D2E07]/60 to-transparent"
      />
    </>
  );
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const hasSession = useHasStoredSession();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [supplyType, setSupplyType] = useState<'intra' | 'inter'>('intra');
  const [portalTabIdx, setPortalTabIdx] = useState<number>(2);
  const startPath = hasSession ? '/dashboard' : '/signup';

  return (
    <div className="ujrat-landing-page min-h-screen overflow-x-clip bg-white text-[#111827] selection:bg-primary-muted">
      <SEOMeta
        title="Free Freelance Invoicing, GST & UPI Payments"
        description="Manage freelance clients, proposals, contracts and GST invoices in one workspace. Share a client portal and collect payments through direct UPI."
        canonicalPath="/"
        ogImageAlt="Ujrat freelance workspace and GST invoice preview"
      />
      <JSONLD
        schema={[
          getOrganizationSchema(),
          getWebsiteSchema(),
          getSoftwareApplicationSchema(),
          getFAQSchema(faqs),
        ]}
        id="ujrat-landing-jsonld"
      />

      <UniversalNavbar activePath="/" />

      <main>
        {/* ── 1. Cobalt Hero + Integrated App Window + Rolling Meadow ──── */}
        <HeroShowcase
          hasSession={hasSession}
          onPrimaryCta={() => void navigate(startPath)}
        />

        {/* ── 2. Editorial Use Cases + Cobalt Bento Grid with Meadow Edge ─ */}
        <section id="use-cases" className="editorial-particle-surface scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <SectionPill>Use Cases</SectionPill>

              <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                <h2 className="font-editorial m-0 max-w-lg text-[36px] sm:text-[46px] lg:text-[50px] leading-[1.03] tracking-[-0.035em] text-[#0F172A]">
                  Workflows for
                  <br />
                  every project stage
                </h2>
                <div className="max-w-[360px] space-y-2.5">
                  <p className="m-0 text-[13.5px] sm:text-[14px] leading-[1.6] text-[#4B5563]">
                    Ujrat helps organize proposals, GST invoices, and UPI settlements while maintaining clarity and control.
                  </p>
                  <Link
                    to="/use-cases/"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
                  >
                    Explore all use cases <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>

            {/* Asymmetric Bento Grid */}
            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Card 1: Left (~42%) — Client & Project Handoff */}
              <Reveal className="lg:col-span-5">
                <div className="bento-cobalt-card flex min-h-[385px] sm:min-h-[410px] flex-col justify-between p-7 sm:p-8 text-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-12 -left-12 h-44 w-44 rounded-full border border-white/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-20 h-40 w-40 translate-x-10 rounded-full border border-white/15"
                  />

                  <div className="relative z-10 mx-auto mt-6 flex items-center justify-center">
                    <div className="relative flex items-center">
                      <div className="relative z-10 flex h-18 w-18 items-center justify-center rounded-full bg-white text-[#111827] shadow-[0_14px_30px_rgba(4,16,68,0.4)]">
                        <Briefcase className="h-7 w-7" aria-hidden="true" />
                      </div>
                      <div
                        aria-hidden="true"
                        className="-mx-2 h-2 w-12 rotate-[26deg] bg-white/95"
                      />
                      <div className="relative z-10 mt-14 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#111827] shadow-[0_14px_30px_rgba(4,16,68,0.4)]">
                        <IndianRupee className="h-5 w-5" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  <CardMeadowEdge heightClass="h-56 sm:h-64" />
                  <div className="relative z-10 mt-auto pt-14">
                    <h3 className="m-0 text-[18px] font-semibold tracking-[-0.015em] text-white">
                      Client &amp; Project Handoff
                    </h3>
                    <p className="mx-auto mt-1.5 mb-0 max-w-[275px] text-[12.5px] leading-[1.55] text-white/88">
                      Share one private portal link for proposals, agreements, and invoice-gated file releases.
                    </p>
                  </div>
                </div>
              </Reveal>

              {/* Card 2: Right (~58%) — GST & Invoicing Pipeline */}
              <Reveal delayMs={70} className="lg:col-span-7">
                <div className="bento-cobalt-card flex min-h-[385px] sm:min-h-[410px] flex-col justify-between p-6 sm:p-8 text-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 600 180"
                    className="pointer-events-none absolute inset-x-0 top-10 h-44 w-full opacity-20"
                    fill="none"
                  >
                    <path d="M40 120 Q 190 40, 320 90 T 560 70" stroke="#ffffff" strokeWidth="1.2" />
                  </svg>

                  <div className="relative z-10 mt-5 pb-6 flex items-center justify-center gap-2 sm:gap-2.5">
                    <div className="hidden sm:block w-[144px] xl:w-[156px] shrink-0 rounded-[5px] border border-white/18 bg-[#081C66]/80 p-2.5 xl:p-3 text-left shadow-lg backdrop-blur-xs">
                      <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <Zap className="h-3 w-3 text-[#93C5FD]" aria-hidden="true" />
                          Trigger
                        </span>
                        <MoreVertical className="h-3 w-3 text-white/50" aria-hidden="true" />
                      </div>
                      <p className="m-0 mt-2 text-[10px] text-white/78 truncate">
                        Project milestone approved
                      </p>
                    </div>

                    <div className="hidden sm:block h-px w-4 xl:w-5 bg-white/40 shrink-0" aria-hidden="true" />

                    <div className="relative w-full max-w-[216px] sm:w-[186px] xl:w-[200px] shrink-0 rounded-[5px] border border-white/30 bg-[#0B2378]/90 p-3 text-left shadow-xl backdrop-blur-xs">
                      <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <Search className="h-3 w-3 text-[#93C5FD]" aria-hidden="true" />
                          Compute GST
                        </span>
                        <MoreVertical className="h-3 w-3 text-white/50" aria-hidden="true" />
                      </div>
                      <p className="m-0 mt-2 text-[10px] text-white/84">
                        CGST + SGST or IGST split
                      </p>

                      <div className="absolute right-2 sm:-right-4 -bottom-4 inline-flex items-center gap-1">
                        <MousePointer className="h-3.5 w-3.5 fill-white text-[#0B0E14]" aria-hidden="true" />
                        <span className="rounded-full bg-[#0B0E14] px-2 py-0.5 text-[9.5px] font-medium text-white shadow-md">
                          clean split
                        </span>
                      </div>
                    </div>

                    <div className="hidden sm:block h-px w-4 xl:w-5 bg-white/40 shrink-0" aria-hidden="true" />

                    <div className="hidden sm:block w-[150px] xl:w-[164px] shrink-0 rounded-[5px] border border-white/20 bg-[#081C66]/80 p-2.5 xl:p-3 text-left shadow-lg backdrop-blur-xs">
                      <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="h-3 w-3 text-[#86EFAC]" aria-hidden="true" />
                          Validate
                        </span>
                        <MoreVertical className="h-3 w-3 text-white/50" aria-hidden="true" />
                      </div>
                      <p className="m-0 mt-2 text-[10px] text-white/78">SAC &amp; State code</p>
                      <div className="mt-2 flex flex-wrap gap-1 font-mono text-[8.5px] text-white/88">
                        <span className="rounded-[2px] bg-[#0B0E14]/75 px-1.5 py-0.5">sac</span>
                        <span className="rounded-[2px] bg-[#0B0E14]/75 px-1.5 py-0.5">cgst</span>
                        <span className="rounded-[2px] bg-[#0B0E14]/75 px-1.5 py-0.5">sgst</span>
                        <span className="rounded-[2px] bg-[#0B0E14]/75 px-1.5 py-0.5">utr</span>
                      </div>
                    </div>
                  </div>

                  <CardMeadowEdge heightClass="h-56 sm:h-64" />
                  <div className="relative z-10 mt-auto pt-14">
                    <h3 className="m-0 text-[18px] font-semibold tracking-[-0.015em] text-white">
                      GST &amp; Invoicing
                    </h3>
                    <p className="mx-auto mt-1.5 mb-0 max-w-[395px] text-[12.5px] leading-[1.55] text-white/88">
                      Calculate intra-state CGST + SGST or inter-state IGST automatically and export GSTR-1 CSV reports.
                    </p>
                  </div>
                </div>
              </Reveal>

              {/* Card 3: Full Width Wide Card — Direct UPI & Cashflow */}
              <Reveal delayMs={100} className="lg:col-span-12">
                <div className="bento-cobalt-card flex min-h-[305px] sm:min-h-[330px] flex-col justify-between p-7 sm:p-9">
                  {/* Right-angled sunlit grass close-up */}
                  <img
                    src="/landing-meadow.webp"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 h-[145%] w-[85%] object-cover object-right-bottom opacity-95 select-none"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C2B90] via-[#0F33A1]/78 to-[#123CB6]/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#092105]/75 to-transparent"
                  />

                  <div className="relative z-10 mx-auto w-full max-w-[680px] pt-1">
                    <p className="m-0 text-[14.5px] font-semibold text-white">
                      Direct UPI Settlement Trend
                    </p>
                    <p className="m-0 mt-0.5 text-[11.5px] text-white/78">
                      0% Ujrat Gateway Commission
                    </p>

                    <div className="relative mt-6 h-24 sm:h-28 w-full">
                      <svg
                        viewBox="0 0 640 100"
                        className="h-full w-full overflow-visible"
                        fill="none"
                        aria-hidden="true"
                      >
                        <line x1="0" y1="30" x2="640" y2="30" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
                        <line x1="0" y1="82" x2="640" y2="82" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
                        <path
                          d="M0 82 L 320 82 C 420 82, 510 56, 640 22"
                          stroke="#ffffff"
                          strokeWidth="1.8"
                          className="trend-draw-path"
                        />
                        <circle cx="482" cy="59" r="4" fill="#ffffff" />
                      </svg>

                      <div className="absolute right-[18%] sm:right-[22%] top-6 flex items-center gap-1.5">
                        <span className="rounded-full bg-white/95 backdrop-blur-md px-3 py-1 tabular-amount text-[11px] font-semibold text-[#111827] shadow-lg">
                          ₹41,300 paid
                        </span>
                        <MousePointer
                          className="h-3.5 w-3.5 translate-y-2 fill-[#0B0E14] text-white"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 mt-6 max-w-md">
                    <h3 className="m-0 text-[18px] font-semibold tracking-[-0.015em] text-white">
                      Direct UPI &amp; Cashflow
                    </h3>
                    <p className="mt-1.5 mb-0 text-[12.5px] leading-[1.55] text-white/88">
                      Generate exact-amount UPI QR codes and app links straight to your bank account with full UTR tracking.
                    </p>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── 3. Editorial Feature Story A: Interactive Client Portal Panel ── */}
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
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#15803D]">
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

        {/* ── 4. Editorial Feature Story B: Indian GST Engine Panel ─────── */}
        <section id="gst-compliance" className="scroll-mt-20 border-t border-[#EAECEF] bg-white py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:px-8 lg:grid-cols-12 lg:items-center lg:gap-14">
            <Reveal className="order-2 lg:order-1 lg:col-span-7">
              <div className="bento-cobalt-card p-5 pb-12 sm:p-8 sm:pb-16">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full border border-white/15"
                />
                <CardMeadowEdge heightClass="h-44 sm:h-52" />

                <div className="relative z-10 rounded-[6px] border border-white/30 bg-white p-5 sm:p-6 text-[#111827] shadow-[0_24px_48px_-12px_rgba(3,14,62,0.52)] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="m-0 text-[13px] font-semibold text-[#111827]">Tax preview</p>
                      <p className="m-0 tabular-amount text-[11.5px] text-[#6B7280]">
                        Example · service amount ₹35,000
                      </p>
                    </div>
                    <div
                      className="inline-flex rounded-[4px] border border-[#E5E7EB] bg-[#FAFBFD] p-0.5"
                      role="group"
                      aria-label="Example place of supply"
                    >
                      <button
                        type="button"
                        aria-pressed={supplyType === 'intra'}
                        onClick={() => setSupplyType('intra')}
                        className={`rounded-[3px] px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                          supplyType === 'intra'
                            ? 'bg-[#0B0E14] text-white'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        Same state
                      </button>
                      <button
                        type="button"
                        aria-pressed={supplyType === 'inter'}
                        onClick={() => setSupplyType('inter')}
                        className={`rounded-[3px] px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                          supplyType === 'inter'
                            ? 'bg-[#0B0E14] text-white'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        Other state
                      </button>
                    </div>
                  </div>

                  <div className="rounded-[5px] border border-[#EAECEF] bg-[#FAFBFD] p-4 sm:p-5">
                    <div className="flex items-center justify-between border-b border-[#EAECEF] pb-3 text-[12px]">
                      <span className="text-[#6B7280]">Supply</span>
                      <span className="font-semibold text-[#111827]">
                        {supplyType === 'intra' ? 'Intra-state' : 'Inter-state'}
                      </span>
                    </div>
                    <div className="space-y-2.5 py-3.5 text-[12.5px]">
                      <div className="flex justify-between">
                        <span className="text-[#6B7280]">Service amount</span>
                        <span className="tabular-amount font-medium text-[#111827]">₹35,000.00</span>
                      </div>
                      {supplyType === 'intra' ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#6B7280]">CGST · 9%</span>
                            <span className="tabular-amount font-medium text-[#111827]">₹3,150.00</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6B7280]">SGST · 9%</span>
                            <span className="tabular-amount font-medium text-[#111827]">₹3,150.00</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between">
                          <span className="text-[#6B7280]">IGST · 18%</span>
                          <span className="tabular-amount font-medium text-[#111827]">₹6,300.00</span>
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between border-t border-[#EAECEF] pt-3 text-[14px] font-semibold text-[#111827]">
                      <span>Total</span>
                      <span className="tabular-amount text-[15px] font-bold text-primary">₹41,300.00</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6B7280]">
                    <span className="font-mono">SAC 998314 · GSTR-1 CSV ready</span>
                    <span className="font-mono font-semibold text-[#15803D]">Verified ledger math</span>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={80} className="order-1 lg:order-2 lg:col-span-5">
              <SectionPill>Indian GST Engine</SectionPill>
              <h2 className="font-editorial mt-5 mb-0 text-[34px] sm:text-[42px] leading-[1.04] tracking-[-0.035em] text-[#0F172A]">
                See the tax split before sending.
              </h2>
              <p className="mt-4 mb-0 text-[14px] leading-[1.65] text-[#4B5563]">
                Ujrat inspects your workspace state and client place of supply to apply CGST + SGST or IGST cleanly, while keeping issued tax snapshots locked.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {['SAC 998314', 'CGST + SGST', 'IGST 18%', 'GSTR-1 CSV'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[4px] border border-[#E5E7EB] bg-[#FAFBFD] px-3 py-1.5 font-mono text-[11px] font-medium text-[#374151]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <Link
                to="/gst/"
                className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
              >
                How GST is calculated <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ── 5. Cobalt Pricing Card with Meadow Horizon ────────────────── */}
        <section id="pricing" className="scroll-mt-20 border-t border-[#EAECEF] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="pricing-cobalt-card p-8 pb-32 sm:p-12 sm:pb-36">
                <CardMeadowEdge heightClass="h-44 sm:h-52" />
                <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-6">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-semibold text-white">
                      Simple pricing
                    </span>
                    <h2 className="font-editorial mt-5 mb-0 text-[36px] sm:text-[46px] leading-[1.03] tracking-[-0.035em] text-white">
                      The core workspace costs ₹0 forever.
                    </h2>
                    <p className="mt-4 mb-0 max-w-md text-[13.5px] sm:text-[14px] leading-[1.6] text-white/86">
                      No subscription tiers, per-client limits, or payment gateway cuts on your direct UPI transfers. Payments go straight to your UPI ID — Ujrat never touches the money.
                    </p>
                  </div>

                  <div className="lg:col-span-6 space-y-6">
                    <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                      {[
                        'Client & project tracking',
                        'Proposals & agreements',
                        'CGST, SGST & IGST invoices',
                        'Zero-auth client portals',
                        'Direct UPI QR & app links',
                        'UTR payment records & GSTR-1',
                      ].map((feature) => (
                        <div key={feature} className="flex items-center gap-2.5 text-[13px] text-white/95">
                          <Check className="h-4 w-4 shrink-0 text-[#86EFAC]" aria-hidden="true" />
                          <span>{feature}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => void navigate(startPath)}
                        className="inline-flex h-12 items-center justify-center rounded-[3px] bg-white px-5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#EDF2FF] transition-colors cursor-pointer"
                      >
                        {hasSession ? 'Open Workspace' : 'Get Started Free'}
                      </button>
                      <Link
                        to="/pricing/"
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-white/92 hover:text-white transition-colors"
                      >
                        Full pricing details <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── 6. Minimal Hairline FAQ Accordion ──────────────────────────── */}
        <section id="faq-section" className="scroll-mt-20 border-t border-[#EAECEF] bg-white py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:px-8 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-5">
              <SectionPill>Questions</SectionPill>
              <h2 className="font-editorial mt-5 mb-0 max-w-sm text-[34px] sm:text-[42px] leading-[1.04] tracking-[-0.035em] text-[#0F172A]">
                A few things people ask.
              </h2>
              <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-[#4B5563]">
                More detail on direct UPI payments, Indian GST splits, and client portal links.
              </p>
              <Link
                to="/faq/"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
              >
                Visit the help center <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="lg:col-span-7 divide-y divide-[#EAECEF] border-y border-[#EAECEF]">
              {faqs.map((faq, i) => {
                const open = openFaq === i;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : i)}
                      className="group flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer"
                    >
                      <span className="text-[15px] font-semibold text-[#111827] group-hover:text-primary transition-colors">
                        {faq.q}
                      </span>
                      <Plus
                        className={`h-4 w-4 shrink-0 text-[#6B7280] transition-transform duration-200 ${
                          open ? 'rotate-45 text-primary' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div className="accordion-panel" data-open={open ? 'true' : 'false'}>
                      <div>
                        <p className="mb-0 pb-5 pr-8 text-[13.5px] leading-[1.7] text-[#4B5563]">
                          {faq.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter
        variant="landing"
        tagline="Clients, projects, GST invoices and direct UPI payments in one workspace for independent professionals in India."
      />
    </div>
  );
};

export default LandingPage;
