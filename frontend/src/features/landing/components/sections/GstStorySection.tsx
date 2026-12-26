import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Reveal } from '../MotionPrimitives';
import {
  SectionPill,
  CardMeadowEdge,
} from './SectionPrimitives';

export function GstStorySection() {
  const [supplyType, setSupplyType] = useState<'intra' | 'inter'>('intra');

  return (
    <>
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
                        className={`min-h-8 rounded-[3px] px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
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
                        className={`min-h-8 rounded-[3px] px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                          supplyType === 'inter'
                            ? 'bg-[#0B0E14] text-white'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        Other state
                      </button>
                    </div>
                  </div>

                  <div className="rounded-[5px] border border-[#EAECEF] bg-[#FAFBFD] p-4 sm:p-5" aria-live="polite">
                    <div className="flex items-center justify-between border-b border-[#EAECEF] pb-3 text-[12px]">
                      <span className="text-[#6B7280]">Supply</span>
                      <span className="font-semibold text-[#111827]">
                        {supplyType === 'intra' ? 'Intra-state' : 'Inter-state'}
                      </span>
                    </div>
                    <div key={supplyType} className="animate-fade-in space-y-2.5 py-3.5 text-[12.5px]">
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
    </>
  );
}

