import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  Check,
  IndianRupee,
  MoreVertical,
  MousePointer,
  Search,
  Zap,
} from 'lucide-react';
import { Reveal } from '../MotionPrimitives';
import {
  SectionPill,
  CardMeadowEdge,
} from './SectionPrimitives';

export function UseCasesSection() {
  return (
    <>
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
                    width={1440}
                    height={480}
                    loading="lazy"
                    decoding="async"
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
    </>
  );
}

