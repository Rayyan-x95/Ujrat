import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import { Reveal } from '../MotionPrimitives';
import { SectionPill } from './SectionPrimitives';
import { LANDING_FAQS } from '../../pages/landingFaqs';

export function FaqSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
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

            <Reveal delayMs={80} className="lg:col-span-7">
              <div className="divide-y divide-[#EAECEF] border-y border-[#EAECEF]">
                {LANDING_FAQS.map((faq, i) => {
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
            </Reveal>
          </div>
        </section>
    </>
  );
}

