import {
  Link,
  useNavigate,
} from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
} from 'lucide-react';
import { Reveal } from '../MotionPrimitives';
import { CardMeadowEdge } from './SectionPrimitives';

export function PricingSection({ hasSession, startPath }: { hasSession: boolean; startPath: string }) {
  const navigate = useNavigate();

  return (
    <>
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
                      The core workspace costs <span className="tabular-amount">₹0</span> forever.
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
    </>
  );
}

