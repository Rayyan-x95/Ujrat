import React from 'react';
import {
  Link,
} from 'react-router-dom';
import {
  SEOMeta,
} from '@/shared/ui/SEOMeta';
import {
  JSONLD,
  getOrganizationSchema,
  getTechArticleSchema,
  getPricingOfferSchema,
} from '@/shared/ui/JSONLD';
import {
  Reveal,
} from '@/features/landing/components/MotionPrimitives';
import {
  IndianRupee,
  MousePointer,
  Zap,
  Search,
  MoreVertical,
  Lock,
  FileSignature,
  Check,
  ArrowUpRight,
  PiggyBank,
  Layers,
  QrCode,
  FileText,
  Briefcase,
} from 'lucide-react';

import { PublicLayout, PublicHeader } from './PublicLayout';
import { PLAN_TIERS } from '@/app/config/plans';

// Pricing comparison matrix rendered as a real HTML table for crawlers/AI.
// Kept in sync with PLAN_TIERS: Free is live; Solo/Pro are "coming soon".
const PRICING_MATRIX: { feature: string; free: string; solo: string; pro: string }[] = [
  { feature: 'Unlimited clients & projects', free: 'yes', solo: 'yes', pro: 'yes' },
  { feature: 'Indian GST invoicing (CGST, SGST, IGST)', free: 'yes', solo: 'yes', pro: 'yes' },
  { feature: '0% commission direct UPI payouts', free: 'yes', solo: 'yes', pro: 'yes' },
  { feature: 'Digital contracts with audit trail', free: 'yes', solo: 'yes', pro: 'yes' },
  { feature: 'Invoice-gated deliverable vault', free: 'yes', solo: 'yes', pro: 'yes' },
  { feature: 'V2 early access & founding-user perks', free: 'no', solo: 'yes', pro: 'yes' },
  { feature: 'Custom invoice branding', free: 'no', solo: 'Planned', pro: 'Planned' },
  { feature: 'Team seats, roles & approvals', free: 'no', solo: 'no', pro: 'Planned' },
];

const PlanMark: React.FC<{ value: string }> = ({ value }) =>
  value === 'yes' ? (
    <span className="font-semibold text-[#15803D]">✓</span>
  ) : value === 'no' ? (
    <span className="text-[#9CA3AF]">—</span>
  ) : (
    <span className="text-[#6B7280]">{value}</span>
  );

export const PricingPage: React.FC = () => (
  <PublicLayout
    activePath="/pricing"
    header={
      <PublicHeader
        eyebrow="Pricing"
        title="Free forever — Solo & Pro coming soon"
        description="Start free with the full workspace. Paid Solo and Pro tiers are planned for later; nothing is paywalled today."
      />
    }
  >
    <SEOMeta
      title="Pricing — Free Forever, Solo & Pro Coming Soon"
      description="Ujrat is free to use today: full workspace, GST invoicing, 0% commission UPI. Solo and Pro tiers are planned for later — no payment wall yet."
      canonicalPath="/pricing"
    />
    <JSONLD schema={[getOrganizationSchema(), getPricingOfferSchema()]} />
    <article className="mx-auto max-w-4xl space-y-8">
      <Reveal>
        <div className="bento-cobalt-card p-7 pb-24 sm:p-10 sm:pb-28 text-left">
          <img
            src="/landing-meadow.webp"
            alt=""
            aria-hidden="true"
            width={1440}
            height={480}
            loading="lazy"
            decoding="async"
            className="meadow-top-fade pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-40 w-full object-cover sm:object-fill object-bottom select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#071B04]/88 via-[#0E3308]/48 to-transparent"
          />

          <div className="relative z-10 space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4 border-b border-white/15 pb-5">
              <div>
                <h2 className="font-editorial text-[28px] sm:text-[34px] font-normal text-white m-0 tracking-[-0.03em]">
                  Core Workspace
                </h2>
                <p className="text-[13.5px] text-white/80 mt-1 m-0">Full feature access included</p>
              </div>
              <div className="text-right">
                <span className="tabular-amount text-[38px] font-bold text-white leading-none">
                  ₹0
                </span>
                <span className="block text-[12px] text-[#86EFAC] font-semibold mt-1">
                  Free Forever
                </span>
              </div>
            </div>

            <ul className="space-y-3 text-[13.5px] text-white/90 m-0 p-0 list-none">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#86EFAC] shrink-0" />
                <span>
                  <strong className="text-white">Unlimited Clients &amp; Projects</strong> — No limits or quotas
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#86EFAC] shrink-0" />
                <span>
                  <strong className="text-white">Indian GST Invoicing Engine</strong> — CGST, SGST, IGST &amp; SAC 998314
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#86EFAC] shrink-0" />
                <span>
                  <strong className="text-white">0% Commission Direct UPI Payouts</strong> — Keep 100% of your earnings
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#86EFAC] shrink-0" />
                <span>
                  <strong className="text-white">Digital Contracts with Audit Trail</strong> — Signed acceptance record, not a CA-backed e-sign
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#86EFAC] shrink-0" />
                <span>
                  <strong className="text-white">Invoice-Gated Deliverable Vault</strong> — Technical file access lock until payment clears
                </span>
              </li>
            </ul>

            <div className="pt-2">
              <Link
                to="/signup"
                className="inline-flex h-10 items-center justify-center rounded-[3px] bg-white px-5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#EDF2FF] transition-colors"
              >
                Create Free Workspace
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <div className="overflow-x-auto rounded-[6px] border border-[#E6E9EF] bg-white text-left">
          <table className="w-full border-collapse text-[13.5px]">
            <caption className="sr-only">Ujrat plan comparison: Free, Solo and Pro</caption>
            <thead>
              <tr className="border-b border-[#E6E9EF] bg-[#FAFBFD] text-[#111827]">
                <th scope="col" className="px-4 py-3 text-left font-semibold">What you get</th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">Free<span className="block text-[11px] font-normal text-[#6B7280]">₹0 forever</span></th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">Solo<span className="block text-[11px] font-normal text-[#6B7280]">Coming soon</span></th>
                <th scope="col" className="px-4 py-3 text-center font-semibold">Pro<span className="block text-[11px] font-normal text-[#6B7280]">Coming soon</span></th>
              </tr>
            </thead>
            <tbody className="text-[#374151]">
              {PRICING_MATRIX.map((row) => (
                <tr key={row.feature} className="border-b border-[#EAECEF] last:border-0">
                  <th scope="row" className="px-4 py-3 text-left font-medium text-[#111827]">{row.feature}</th>
                  <td className="px-4 py-3 text-center"><PlanMark value={row.free} /></td>
                  <td className="px-4 py-3 text-center"><PlanMark value={row.solo} /></td>
                  <td className="px-4 py-3 text-center"><PlanMark value={row.pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      <Reveal delayMs={40}>
        <div className="grid gap-4 sm:grid-cols-2">
          {PLAN_TIERS.filter((tier) => tier.comingSoon).map((tier) => (
            <div
              key={tier.id}
              className="p-6 sm:p-7 border border-[#E6E9EF] bg-white rounded-[6px] text-left flex flex-col"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-editorial text-[22px] font-normal text-[#111827] m-0">
                  {tier.name}
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                  Coming soon
                </span>
              </div>
              <p className="text-[20px] font-bold text-[#111827] mt-2 mb-0">
                {tier.priceLabel}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-0.5 mb-0">
                {tier.periodLabel}
              </p>
              <p className="text-[13.5px] text-[#4B5563] mt-2 mb-0">
                {tier.blurb}
              </p>
              <ul className="space-y-2.5 text-[13.5px] text-[#374151] mt-4 mb-6 p-0 list-none">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="mt-auto inline-flex h-10 items-center justify-center rounded-[3px] border border-[#E6E9EF] px-5 text-[12.5px] font-semibold text-[#9CA3AF] cursor-not-allowed"
              >
                {tier.ctaLabel}
              </button>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-[#6B7280] mt-3 m-0 text-center">
          Everything is free while Ujrat is in beta — no payment wall. Paid tiers come later, only if they earn their keep.
        </p>
      </Reveal>

      <Reveal delayMs={80}>
        <div className="p-6 sm:p-7 border border-[#E6E9EF] bg-[#FAFBFD] rounded-[6px] text-left space-y-2">
          <h3 className="text-[16px] font-semibold text-[#111827] flex items-center gap-2 m-0">
            <PiggyBank className="h-4 w-4 text-primary" /> Save ₹10,000+ a year in gateway fees
          </h3>
          <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
            Traditional billing platforms and payment gateways charge 2% to 4% (plus 18% GST on processing fees). On ₹5,00,000 of freelance client invoicing, direct UPI settlement avoids ₹10,000 to ₹20,000+ in gateway deductions, alongside an assumed ₹12,000+ in third-party software subscription fees every year.
          </p>
        </div>
      </Reveal>
    </article>
  </PublicLayout>
);

// 5. Features Page

export const FeaturesPage: React.FC = () => (
  <PublicLayout
    activePath="/features"
    header={
      <PublicHeader
        eyebrow="Features"
        title="Freelance CRM, GST Invoicing & UPI Payment Features"
        description="From initial client lead to final zero-fee UPI bank settlement, Ujrat unifies your entire freelance lifecycle into one sequential pipeline."
        cta={
          <>
            <Link
              to="/signup"
              className="inline-flex h-10 items-center justify-center rounded-[3px] bg-[#0B0E14] px-5 text-[12.5px] font-medium text-white hover:bg-[#19202D] transition-colors"
            >
              Get Started Free
            </Link>
            <Link
              to="/gst/"
              className="inline-flex h-10 items-center justify-center rounded-[3px] border border-white/35 px-5 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors"
            >
              Explore GST Engine
            </Link>
          </>
        }
      />
    }
  >
    <SEOMeta
      title="Freelance CRM, GST Invoices & UPI Payments Features"
      description="Explore Ujrat's freelance workspace: client CRM, proposal templates, digital contracts with signature audit trails, Indian GST invoices, and zero-fee UPI QR payments."
      canonicalPath="/features"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getTechArticleSchema(
          'The Complete Freelancer Operating System Features',
          'End-to-end freelance workflow engine for Indian freelancers: client CRM, digital contracts, automated GST, and zero-fee UPI payments.',
          '/features'
        ),
      ]}
    />
    <article className="space-y-12">
      <Reveal>
        <div className="bento-cobalt-card p-6 sm:p-8 space-y-3">
          <span className="relative z-10 inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-semibold text-white">
            What is Ujrat?
          </span>
          <p className="relative z-10 text-[14.5px] text-white/90 leading-[1.7] m-0 max-w-4xl">
            Ujrat is a unified freelance workspace designed for Indian independent developers, designers, writers, and consultants. It replaces fragmented spreadsheets by combining client CRM, proposal creation, digital contracts with a documented acceptance trail, automated intra-state (CGST + SGST) and inter-state (IGST) taxation, direct zero-fee UPI payments, and payment-gated file delivery in a single workflow.
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          {
            icon: Briefcase,
            title: 'Client Directory & GST Profiles',
            desc: 'Centralize client contacts, billing states, GSTINs, account status, and internal workspace notes in one structured directory so every project and invoice starts with accurate place-of-supply details.',
          },
          {
            icon: FileText,
            title: 'Indian GST & TDS Invoicing Engine',
            desc: 'Automatic intra-state (CGST + SGST), inter-state (IGST), SEZ, and zero-rated export (LUT) routing with integer paise precision, SAC/HSN codes (998314), Section 194J/194C TDS deductions, multi-currency INR conversion, and GSTR-1 CSV export.',
          },
          {
            icon: QrCode,
            title: 'Zero-Fee Direct UPI Payouts',
            desc: 'NPCI-compliant dynamic UPI intent links and QR codes compatible with Google Pay, PhonePe, Paytm, and BHIM. Direct bank-to-bank settlement with 0% gateway commission and UTR verification tracking.',
          },
          {
            icon: FileSignature,
            title: 'Digital Contracts with Audit Trail',
            desc: 'Freelance agreements with a tamper-evident acceptance record: signer name, UTC timestamp, and IP address in an append-only table that rejects edits and deletions.',
          },
          {
            icon: Lock,
            title: 'Invoice-Gated Deliverable Vault',
            desc: 'Protect final work in private Supabase storage buckets. Download links are issued via short-lived signed URLs and stay locked on the client portal until all issued project invoices are paid (technical file gating only; Ujrat never holds funds).',
          },
          {
            icon: Layers,
            title: 'Dedicated Zero-Auth Client Portal',
            desc: 'Share a private, expiring token link with clients to approve proposals, sign agreements, pay via direct UPI, and download cleared assets without creating an account.',
          },
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <Reveal key={card.title} delayMs={(i % 3) * 75}>
              <div className="h-full rounded-[6px] border border-[#E6E9EF] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3 transition-all duration-200 hover:border-primary/35 hover:shadow-md">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[5px] bg-primary-subtle text-primary">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h2 className="text-[16px] font-semibold text-[#111827] m-0">{card.title}</h2>
                <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">{card.desc}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </article>
  </PublicLayout>
);

// 6. GST Engine Page

export const UseCasesPage: React.FC = () => (
  <PublicLayout
    activePath="/use-cases"
    header={
      <PublicHeader
        eyebrow="Use Cases"
        title="Freelance Use Cases: Client Portals, GST & UPI Workflows"
        description="See how independent studios, developers, and consultants manage proposals, Indian GST billing, and zero-commission UPI settlements in one pipeline."
        cta={
          <>
            <Link
              to="/signup"
              className="inline-flex h-9 items-center justify-center rounded-[3px] bg-[#0B0E14] px-4.5 text-[12px] font-medium text-white hover:bg-[#19202D] transition-colors"
            >
              Get Started Free
            </Link>
            <Link
              to="/features/"
              className="inline-flex h-9 items-center justify-center rounded-[3px] border border-white/35 px-4.5 text-[12px] font-medium text-white hover:bg-white/10 transition-colors"
            >
              Explore Features
            </Link>
          </>
        }
      />
    }
  >
    <SEOMeta
      title="Freelance Use Cases — Client Portals, GST & UPI Workflows | Ujrat"
      description="Explore how Indian freelancers, studios, and consultants use Ujrat for client portals, digital contracts, CGST/SGST/IGST invoicing, and direct UPI payouts."
      canonicalPath="/use-cases"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getTechArticleSchema(
          'Freelance Use Cases — Client Portals, GST & UPI Workflows',
          'Practical workflows for Indian studios, retainers, inter-state GST consulting, and international LUT exports.',
          '/use-cases'
        ),
      ]}
    />
    <article className="space-y-14">
      {/* Cobalt Bento Trio matching Landing Page */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <div className="bento-cobalt-card flex min-h-[340px] flex-col justify-between p-7 text-center">
            <div className="relative z-10 mx-auto mt-4 flex items-center justify-center">
              <div className="relative flex items-center">
                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#111827] shadow-lg">
                  <Briefcase className="h-6 w-6" aria-hidden="true" />
                </div>
                <div aria-hidden="true" className="-mx-2 h-2 w-10 rotate-[26deg] bg-white/95" />
                <div className="relative z-10 mt-12 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#111827] shadow-lg">
                  <IndianRupee className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
              </div>
            </div>
            <img
              src="/landing-meadow.webp"
              alt=""
              aria-hidden="true"
              width={1440}
              height={480}
              loading="lazy"
              decoding="async"
              className="meadow-top-fade pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full object-cover sm:object-fill object-bottom select-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#071B04]/92 via-[#0D2E07]/60 to-transparent"
            />
            <div className="relative z-10 mt-auto pt-12">
              <h2 className="m-0 text-[18px] font-semibold text-white">Client &amp; Project Handoff</h2>
              <p className="mx-auto mt-1.5 mb-0 max-w-[270px] text-[12.5px] leading-[1.55] text-white/88">
                Keep proposals, signed scopes, and invoice-gated files under one private client link.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delayMs={70} className="lg:col-span-7">
          <div className="bento-cobalt-card flex min-h-[340px] flex-col justify-between p-6 sm:p-7 text-center">
            <div className="relative z-10 mt-4 pb-6 flex items-center justify-center gap-2 sm:gap-2.5">
              <div className="hidden sm:block w-[144px] xl:w-[154px] shrink-0 rounded-[5px] border border-white/18 bg-[#081C66]/80 p-2.5 xl:p-3 text-left">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-3 w-3 text-[#93C5FD]" aria-hidden="true" />
                    Trigger
                  </span>
                  <MoreVertical className="h-3 w-3 text-white/50" aria-hidden="true" />
                </div>
                <p className="m-0 mt-2 text-[10px] text-white/78 truncate">Milestone approved</p>
              </div>
              <div className="hidden sm:block h-px w-4 xl:w-5 bg-white/40 shrink-0" aria-hidden="true" />
              <div className="relative w-full max-w-[216px] sm:w-[186px] xl:w-[196px] shrink-0 rounded-[5px] border border-white/30 bg-[#0B2378]/90 p-3 text-left shadow-xl">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                  <span className="inline-flex items-center gap-1.5">
                    <Search className="h-3 w-3 text-[#93C5FD]" aria-hidden="true" />
                    Compute GST
                  </span>
                  <MoreVertical className="h-3 w-3 text-white/50" aria-hidden="true" />
                </div>
                <p className="m-0 mt-2 text-[10px] text-white/84">CGST + SGST or IGST split</p>
                <div className="absolute right-2 sm:-right-4 -bottom-4 inline-flex items-center gap-1">
                  <MousePointer className="h-3.5 w-3.5 fill-white text-[#0B0E14]" aria-hidden="true" />
                  <span className="rounded-full bg-[#0B0E14] px-2 py-0.5 text-[9.5px] font-medium text-white">
                    clean split
                  </span>
                </div>
              </div>
              <div className="hidden sm:block h-px w-4 xl:w-5 bg-white/40 shrink-0" aria-hidden="true" />
              <div className="hidden sm:block w-[148px] xl:w-[158px] shrink-0 rounded-[5px] border border-white/20 bg-[#081C66]/80 p-2.5 xl:p-3 text-left">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-white">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-[#86EFAC]" aria-hidden="true" />
                    Validate
                  </span>
                  <MoreVertical className="h-3 w-3 text-white/50" aria-hidden="true" />
                </div>
                <p className="m-0 mt-2 text-[10px] text-white/78">SAC 998314</p>
              </div>
            </div>
            <img
              src="/landing-meadow.webp"
              alt=""
              aria-hidden="true"
              width={1440}
              height={480}
              loading="lazy"
              decoding="async"
              className="meadow-top-fade pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full object-cover sm:object-fill object-bottom select-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#071B04]/92 via-[#0D2E07]/60 to-transparent"
            />
            <div className="relative z-10 mt-auto pt-12">
              <h2 className="m-0 text-[18px] font-semibold text-white">GST &amp; Invoicing</h2>
              <p className="mx-auto mt-1.5 mb-0 max-w-[380px] text-[12.5px] leading-[1.55] text-white/88">
                Automatically split intra-state CGST + SGST or apply IGST and export GSTR-1 CSV returns.
              </p>
            </div>
          </div>
        </Reveal>
      </div>

      {/* 4 Real Freelancer Scenarios */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            tag: 'DESIGN & DEV STUDIOS',
            title: 'Fixed-scope projects with escrow handoff',
            desc: 'Send a proposal, capture client acceptance on the agreement, collect milestone payments via UPI QR, and release source files automatically when invoices settle.',
            link: '/contracts/',
            linkLabel: 'See contract trails',
          },
          {
            tag: 'CONSULTANTS & ADVISORS',
            title: 'Monthly retainers with clean GST splits',
            desc: 'Reuse saved client billing profiles and SAC codes (998314 / 998313) so every retainer invoice calculates CGST + SGST or IGST accurately with zero manual spreadsheets.',
            link: '/gst/',
            linkLabel: 'Review GST rules',
          },
          {
            tag: 'INDEPENDENT DEVELOPERS',
            title: 'Zero-commission direct UPI settlements',
            desc: 'Skip the 2–4% gateway cut on domestic projects. Clients scan a dynamic UPI QR or open GPay/PhonePe directly, and you verify the 12-digit UTR inside Ujrat.',
            link: '/upi/',
            linkLabel: 'See UPI workflow',
          },
          {
            tag: 'EXPORTING FREELANCERS',
            title: 'Zero-rated international LUT invoicing',
            desc: 'Bill overseas clients cleanly at 0% GST under a Letter of Undertaking (LUT) while keeping all invoices, project records, and client portals in one workspace.',
            link: '/features/',
            linkLabel: 'Explore full workspace',
          },
        ].map((item, idx) => (
          <Reveal key={item.title} delayMs={(idx % 2) * 75}>
            <div className="h-full rounded-[6px] border border-[#E6E9EF] bg-white p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4 transition-all hover:border-primary/35 hover:shadow-md">
              <div className="space-y-2.5">
                <span className="inline-flex rounded-[4px] bg-primary-subtle px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                  {item.tag}
                </span>
                <h3 className="text-[17px] font-semibold text-[#111827] m-0">{item.title}</h3>
                <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">{item.desc}</p>
              </div>
              <Link
                to={item.link}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
              >
                {item.linkLabel} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        ))}
      </div>
    </article>
  </PublicLayout>
);

// 14. Dedicated 404 Page
