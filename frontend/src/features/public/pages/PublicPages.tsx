import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import {
  JSONLD,
  getOrganizationSchema,
  getTechArticleSchema,
  getLegalLegislationSchema,
  getHowToSchema,
  getFAQSchema,
  getPricingOfferSchema,
} from '@/shared/ui/JSONLD';
import { UniversalNavbar, PublicFooter } from '@/shared/ui/UniversalNavbar';
import { Button } from '@/shared/ui/Button';
import { Reveal } from '@/features/landing/components/MotionPrimitives';
import {
  IndianRupee,
  MousePointer,
  Zap,
  Search,
  MoreVertical,
  ShieldCheck,
  Lock,
  FileSignature,
  Check,
  ArrowLeft,
  ArrowUpRight,
  Activity,
  Mail,
  PiggyBank,
  ChevronRight,
  Layers,
  QrCode,
  FileText,
  Briefcase,
} from 'lucide-react';

// Common Public Shell Layout matching the Landing Page editorial system
const PublicLayout: React.FC<{
  children: React.ReactNode;
  activePath: string;
  header?: React.ReactNode;
}> = ({ children, activePath, header }) => {
  const hasCobaltHero = activePath !== '/404';
  return (
    <div className="ujrat-landing-page min-h-screen bg-white text-[#111827] flex flex-col justify-between selection:bg-primary-muted">
      <UniversalNavbar activePath={activePath} cobaltHero={hasCobaltHero} />

      {header}

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        {children}
      </main>

      <PublicFooter
        variant="public"
        tagline="Clients, projects, GST invoices and direct UPI payments in one workspace for independent professionals in India."
      />
    </div>
  );
};

// Shared full-bleed Cobalt + Editorial Newsreader + Compact Unchopped Meadow Horizon Hero
const PublicHeader: React.FC<{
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
        className="meadow-top-fade pointer-events-none block h-[125px] sm:h-[165px] lg:h-[185px] w-full object-cover sm:object-fill object-bottom select-none"
      />
    </div>
  </section>
);

// 1. Privacy Policy Page
export const PrivacyPage: React.FC = () => (
  <PublicLayout
    activePath="/privacy"
    header={
      <PublicHeader
        eyebrow="Legal"
        title="Privacy Policy"
        description="Last updated: November 7, 2026"
      />
    }
  >
    <SEOMeta
      title="Privacy Policy"
      description="Ujrat Privacy Policy and Digital Personal Data Protection (DPDP) Act 2023 compliance guidelines for Indian freelancers."
      canonicalPath="/privacy"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getLegalLegislationSchema(
          'Digital Personal Data Protection Act, 2023',
          'DPDP Act 2023 (India)',
          'Data fiduciary standards, purpose limitation, and data principal privacy rights for Indian freelance workspace accounts.'
        ),
      ]}
    />
    <article className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          1. Commitment to Data Privacy &amp; DPDP Alignment
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat is designed in alignment with the Digital Personal Data Protection (DPDP) Act, 2023 of India. We act strictly as a technology facilitator and data fiduciary processing information necessary for your workspace workflows. Personal data (including authentication emails, business profiles, and invoice metadata) is collected solely for user authentication, statutory GST invoicing, and direct UPI payment facilitation. We do not sell, rent, monetize, or disclose your client contacts or financial ledgers to third-party advertising networks.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          2. Information We Collect &amp; Purpose Limitation
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          We collect basic authentication credentials (email address), workspace business profiles (business name, registered state, optional GSTIN), and invoice details strictly required to compute statutory GST liabilities and render dynamic UPI payment QR codes.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          3. User Rights, Erasure &amp; Database Security
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          All workspace data is strictly isolated using PostgreSQL Row-Level Security (RLS) policies. You can access, correct, and export your profile and workspace data from workspace Settings. To request erasure of personal data (such as profile details and non-statutory account information), email us at contact@ninety5.in and we will action the request subject to the retention rules below. Invoice and other legally required GST billing records are retained for the applicable statutory retention period (e.g., up to 6 years under Indian GST laws). Retained records remain access-restricted and are anonymized or deleted once statutory retention requirements expire. Deliverables uploaded to storage buckets remain encrypted and inaccessible to unauthorized parties.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          4. Statutory Grievance Redressal &amp; Escalation
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          In accordance with the Information Technology Rules, 2021 and DPDP guidelines, you may contact our designated Grievance Officer regarding any data privacy or account integrity concerns at{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">
            contact@ninety5.in
          </code>
          . Unresolved grievances may be escalated to the Data Protection Board of India pursuant to applicable rules.
        </p>
      </section>
    </article>
  </PublicLayout>
);

// 2. Terms of Service Page
export const TermsPage: React.FC = () => (
  <PublicLayout
    activePath="/terms"
    header={
      <PublicHeader
        eyebrow="Legal"
        title="Terms of Service"
        description="Last updated: November 7, 2026"
      />
    }
  >
    <SEOMeta
      title="Terms of Service"
      description="Ujrat Terms of Service and legal usage agreement under the Indian Information Technology Act 2000."
      canonicalPath="/terms"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getLegalLegislationSchema(
          'Information Technology Act, 2000 & Bharatiya Sakshya Adhiniyam, 2023',
          'Section 10A (IT Act) & Sections 61, 63 (BSA 2023)',
          'Legal recognition of electronic agreements and electronic record admissibility standards in India.'
        ),
      ]}
    />
    <article className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          1. Proprietary Platform Use
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat is a proprietary software product. The hosted platform is provided as a managed service. You are granted a limited, revocable license to use the platform for your freelance operations under the terms of this agreement.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          2. Digital Acceptance &amp; Evidentiary Recognition
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Contracts and project proposals executed via Ujrat log electronic acceptance metadata, IP addresses, and timestamps to assist in establishing an evidentiary record under Section 10A of the Information Technology Act, 2000 and Sections 61 and 63 of the Bharatiya Sakshya Adhiniyam, 2023 (formerly Section 65B of the Indian Evidence Act, 1872). The enforceability of any contract remains subject to mutual assent, lawful consideration, and substantive contract law requirements.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          3. Disclaimer of Legal &amp; Tax Advice
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat provides workflow tooling, GST arithmetic calculations, and document scaffolding. Ujrat is not a law firm or Chartered Accountant firm and does not provide formal legal representation. Users are encouraged to consult certified tax advisors for complex multi-jurisdictional tax filings.
        </p>
      </section>
    </article>
  </PublicLayout>
);

// 3. Security Page
export const SecurityPage: React.FC = () => (
  <PublicLayout
    activePath="/security"
    header={
      <PublicHeader
        eyebrow="Security"
        title="Security & Isolation Architecture"
        description="Database-level data isolation, private file escrow, and tamper-evident audit logs for freelancers."
      />
    }
  >
    <SEOMeta
      title="Security & Isolation Architecture"
      description="Ujrat security model: PostgreSQL Row-Level Security, private storage escrow, and tamper-evident audit logs."
      canonicalPath="/security"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getTechArticleSchema(
          'Security & Isolation Architecture',
          'Data isolation, private file escrow, and tamper-evident audit logs for Indian freelancers',
          '/security'
        ),
      ]}
    />
    <article className="space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: ShieldCheck,
            title: 'Row-Level Security (RLS)',
            desc: 'PostgreSQL database policies strictly enforce tenant boundaries at the SQL execution layer, preventing any cross-workspace leakage.',
          },
          {
            icon: Lock,
            title: 'Escrow Deliverable Storage',
            desc: 'Source code and creative assets are locked in private storage buckets with automated download gating until invoice payments clear.',
          },
          {
            icon: FileSignature,
            title: 'Tamper-Evident Audit Trails',
            desc: "Signature acceptances record the signer's name, UTC timestamp, and IP address in an append-only table that rejects edits and deletions.",
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <Reveal key={item.title} delayMs={idx * 80}>
              <div className="h-full rounded-[6px] border border-[#E6E9EF] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3 transition-all duration-200 hover:border-primary/35 hover:shadow-md">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-primary-subtle text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-[16px] font-semibold text-[#111827] m-0">{item.title}</h2>
                <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">{item.desc}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </article>
  </PublicLayout>
);

// 4. Pricing Page
export const PricingPage: React.FC = () => (
  <PublicLayout
    activePath="/pricing"
    header={
      <PublicHeader
        eyebrow="Pricing"
        title="Free — no subscription, no commission"
        description="No hidden commissions. No tiered paywalls. Every freelancer gets the full workspace and GST invoicing."
      />
    }
  >
    <SEOMeta
      title="Free Pricing — No Subscription, No Commission"
      description="Ujrat is free to use. No monthly subscription, 0% payment gateway commission, and no client limits for Indian freelancers."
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
                  <strong className="text-white">Deliverables Escrow Vault</strong> — Protect work until payment clears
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
        title="The Complete Freelancer Operating System"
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
            title: 'Invoice-Gated Deliverable Escrow',
            desc: 'Protect final work in private Supabase storage buckets. Download links are issued via short-lived signed URLs and stay locked on the client portal until all issued project invoices are paid.',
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
export const GSTPage: React.FC = () => (
  <PublicLayout
    activePath="/gst"
    header={
      <PublicHeader
        eyebrow="GST Engine"
        title="Automated Indian GST Invoicing Engine"
        description="Built specifically for Indian freelance developers, designers, and consultants navigating the Goods and Services Tax (GST) regime."
      />
    }
  >
    <SEOMeta
      title="Indian GST Invoicing Engine for Freelancers — CGST, SGST, IGST & HSN 998314"
      description="Automated Indian GST calculation engine for freelancers. Instant place of supply routing for CGST + SGST vs IGST, HSN/SAC codes, and Section 194J TDS compliance."
      canonicalPath="/gst"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getLegalLegislationSchema(
          'Central Goods and Services Tax (CGST) Act, 2017',
          'Section 8, Section 31 & Rule 46 (Tax Invoice Rules)',
          'Statutory rules governing intra-state vs inter-state tax routing, HSN/SAC classifications, and electronic invoice standards in India.'
        ),
        getTechArticleSchema(
          'Indian GST Invoicing Engine for Freelancers — Place of Supply & SAC 998314',
          'Complete guide and automated taxation engine for Indian freelance GST calculations: intra-state CGST + SGST, inter-state IGST, SAC 998314, and export of services with LUT.',
          '/gst'
        ),
        getHowToSchema(
          'How to Calculate GST for Freelance Services in India',
          'Step-by-step statutory place-of-supply taxation rules for Indian freelancers billing clients.',
          [
            {
              name: 'Identify Place of Supply',
              text: "Compare your registered state with your client's state located on their billing address or GSTIN.",
            },
            {
              name: 'Apply Tax Regime',
              text: 'If in the same state, apply 9% CGST + 9% SGST (18% total). If in different states, apply 18% IGST. If exporting overseas, apply 0% under a valid LUT.',
            },
            {
              name: 'Assign Official SAC Code',
              text: 'Tag items with SAC 998314 for IT software and design services, or 998313 for consulting.',
            },
            {
              name: 'Apply Integer Paise Rounding',
              text: 'Compute all line item taxes with exact integer paise precision to match statutory GSTR-1 returns.',
            },
          ]
        ),
      ]}
    />
    <article className="space-y-10">
      <Reveal>
        <div className="bento-cobalt-card p-6 sm:p-8 space-y-3">
          <span className="relative z-10 inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-semibold text-white">
            Place of Supply Rules for Indian Freelancers
          </span>
          <p className="relative z-10 text-[14px] text-white/90 leading-[1.7] m-0">
            Under Indian GST law, freelance service taxation depends strictly on the Place of Supply relative to the freelancer's registered state. For intra-state transactions (where the freelancer and client reside in the same state), tax is split equally into 9% Central GST (CGST) and 9% State GST (SGST), totaling 18%. For inter-state transactions (where the client is in a different state), an 18% Integrated GST (IGST) applies. For IT services, consulting, and web development, services fall under SAC Code 998314 or 998313. If exporting services to international clients, transactions qualify as zero-rated supply under a Letter of Undertaking (LUT) with 0% tax liability. Ujrat calculates these place-of-supply rules automatically using integer paise precision rounding to prevent rounding discrepancies in GSTR-1 and GSTR-3B filings.
          </p>
        </div>
      </Reveal>

      <Reveal delayMs={70}>
        <div className="p-6 sm:p-7 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <h2 className="text-[17px] font-semibold text-[#111827] m-0">
            Tax Matrix by Place of Supply
          </h2>
          <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
            When generating an invoice, Ujrat compares your registered state code against the client's place of supply to determine the exact statutory taxation formula:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAECEF] bg-[#FAFBFD]">
                  <th className="py-3 px-3.5 text-[12px] font-semibold text-[#6B7280]">
                    Transaction Type
                  </th>
                  <th className="py-3 px-3.5 text-[12px] font-semibold text-[#6B7280]">
                    Location Rule
                  </th>
                  <th className="py-3 px-3.5 text-[12px] font-semibold text-[#6B7280]">
                    Tax Applied
                  </th>
                  <th className="py-3 px-3.5 text-[12px] font-semibold text-[#6B7280]">
                    Standard Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] text-[#4B5563] [&>tr:hover]:bg-[#FAFBFD]">
                <tr>
                  <td className="py-3 px-3.5 font-semibold text-[#111827]">Intra-State</td>
                  <td className="py-3 px-3.5">Same Indian State</td>
                  <td className="py-3 px-3.5">CGST + SGST</td>
                  <td className="py-3 px-3.5 tabular-amount">9% Central + 9% State (18%)</td>
                </tr>
                <tr>
                  <td className="py-3 px-3.5 font-semibold text-[#111827]">Inter-State</td>
                  <td className="py-3 px-3.5">Different Indian State</td>
                  <td className="py-3 px-3.5">IGST</td>
                  <td className="py-3 px-3.5 tabular-amount">18% Integrated GST</td>
                </tr>
                <tr>
                  <td className="py-3 px-3.5 font-semibold text-[#111827]">Export of Service</td>
                  <td className="py-3 px-3.5">International Client</td>
                  <td className="py-3 px-3.5">Zero-Rated (LUT)</td>
                  <td className="py-3 px-3.5 tabular-amount">0% with Letter of Undertaking</td>
                </tr>
                <tr>
                  <td className="py-3 px-3.5 font-semibold text-[#111827]">SEZ Supply</td>
                  <td className="py-3 px-3.5">Special Economic Zone</td>
                  <td className="py-3 px-3.5">IGST / Zero-Rated</td>
                  <td className="py-3 px-3.5 tabular-amount">With or without IGST per LUT</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Reveal>
          <div className="h-full p-6 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2 transition-all hover:border-primary/35 hover:shadow-md">
            <h3 className="text-[16px] font-semibold text-[#111827] m-0">
              HSN &amp; SAC Code 998314 Support
            </h3>
            <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
              Pre-configured with official SAC code 998314 (Information technology design and development services) and 998313 (IT consulting) for clean GSTR-1 return filing.
            </p>
          </div>
        </Reveal>
        <Reveal delayMs={80}>
          <div className="h-full p-6 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2 transition-all hover:border-primary/35 hover:shadow-md">
            <h3 className="text-[16px] font-semibold text-[#111827] m-0">
              Integer Paise Precision Rounding
            </h3>
            <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
              All monetary calculations are computed using exact integer paise arithmetic, eliminating IEEE 754 floating-point inaccuracies on tax totals.
            </p>
          </div>
        </Reveal>
        <Reveal delayMs={120}>
          <div className="h-full p-6 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2 transition-all hover:border-primary/35 hover:shadow-md">
            <h3 className="text-[16px] font-semibold text-[#111827] m-0">
              Section 194J &amp; 194C TDS Support
            </h3>
            <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
              Track TDS deductions across Sections 194J, 194J (Technical), 194C, 194H, and 194Q so invoices clearly show gross total, TDS withheld, and net receivable.
            </p>
          </div>
        </Reveal>
        <Reveal delayMs={160}>
          <div className="h-full p-6 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2 transition-all hover:border-primary/35 hover:shadow-md">
            <h3 className="text-[16px] font-semibold text-[#111827] m-0">
              Multi-Currency &amp; GSTR-1 CSV Export
            </h3>
            <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
              Issue invoices in INR, USD, EUR, GBP, AED, SGD, or JPY with locked INR conversion snapshots, and export period-filtered GSTR-1 CSV reports from Tax Reports.
            </p>
          </div>
        </Reveal>
      </div>
    </article>
  </PublicLayout>
);

// 7. UPI Page
export const UPIPage: React.FC = () => (
  <PublicLayout
    activePath="/upi"
    header={
      <PublicHeader
        eyebrow="UPI Payments"
        title="Zero-Commission Direct UPI Freelance Invoicing"
        description="Stop losing 2% to 4% of every freelance invoice to third-party payment gateways. Collect payments directly to your bank account via NPCI UPI rails."
      />
    }
  >
    <SEOMeta
      title="Zero-Fee UPI QR & Intent Payment Invoicing for Freelancers | Ujrat"
      description="Accept freelance client payments with 0% payment gateway commission. Generate dynamic UPI QR codes and intent links compatible with GPay, PhonePe, and Paytm."
      canonicalPath="/upi"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getTechArticleSchema(
          'Zero-Commission Direct UPI Invoicing for Indian Freelancers',
          'How dynamic NPCI UPI QR codes and deep links enable 100% direct bank settlement with 0% payment gateway fees.',
          '/upi'
        ),
        getHowToSchema(
          'How to Receive Invoice Payments via Direct Zero-Fee UPI',
          'Steps for Indian freelancers to collect instant client payments without paying 2-4% gateway charges.',
          [
            {
              name: 'Connect VPA / UPI ID',
              text: 'Enter your verified UPI ID or linked bank account in your workspace settings.',
            },
            {
              name: 'Generate Invoice with Dynamic QR',
              text: 'Create an invoice. Ujrat constructs an NPCI-compliant deep-link URL and renders a high-res QR code.',
            },
            {
              name: 'Client Scans or Taps Mobile Intent',
              text: 'On mobile, the client taps direct deep links for GPay/PhonePe; on desktop, they scan the QR code.',
            },
            {
              name: 'Direct Bank Settlement',
              text: 'Funds move to your account with ₹0 deductions. Your bank sets the final credit timing; the client enters the 12-digit UTR for verification.',
            },
          ]
        ),
      ]}
    />
    <article className="space-y-10">
      <Reveal>
        <div className="bento-cobalt-card p-6 sm:p-8 space-y-3">
          <span className="relative z-10 inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-semibold text-white">
            How Zero-Fee UPI Invoicing Works
          </span>
          <p className="relative z-10 text-[14px] text-white/90 leading-[1.7] m-0">
            Traditional payment gateways in India charge 2% to 3% plus 18% GST on processing fees, holding settlement funds for 2 to 3 business days. Ujrat circumvents intermediary gateway commissions by generating dynamic NPCI-compliant Unified Payments Interface (UPI) URI links and high-resolution QR codes. When a freelance client reviews an invoice on the client portal, the system embeds the exact invoice total, currency code, and freelancer Virtual Payment Address (VPA). On mobile devices, clients initiate 1-click payment via Google Pay, PhonePe, Paytm, CRED, or BHIM. On desktop, clients scan the dynamic QR code directly. Funds settle peer-to-peer (P2P/P2M) directly into the freelancer's linked Indian bank account, with ₹0 gateway commissions deducted; the final credit timing is set by the banks.
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            step: '01',
            title: 'Dynamic Deep Link Generation',
            desc: 'When an invoice is created, Ujrat generates an official NPCI specification UPI URI string (upi://pay?pa=...&pn=...&am=...&cu=INR).',
          },
          {
            step: '02',
            title: 'High-Resolution QR Rendering',
            desc: 'The URI is converted to a dynamic QR code on the public client portal and downloadable PDF invoice.',
          },
          {
            step: '03',
            title: '1-Click Mobile Intent',
            desc: 'On mobile devices, clients tap direct deep links for Google Pay, PhonePe, Paytm, CRED, or BHIM.',
          },
          {
            step: '04',
            title: 'Direct Settlement & UTR Logging',
            desc: 'Funds move to your linked bank account with ₹0 deductions. The client submits their 12-digit UTR for verified audit tracking.',
          },
        ].map((item, idx) => (
          <Reveal key={item.step} delayMs={idx * 70}>
            <div className="h-full rounded-[6px] border border-[#E6E9EF] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2.5 transition-all hover:border-primary/35 hover:shadow-md">
              <span className="inline-flex rounded-[4px] bg-primary-subtle px-2 py-0.5 tabular-amount text-[11px] font-semibold text-primary">
                Step {item.step}
              </span>
              <h2 className="text-[16px] font-semibold text-[#111827] m-0">{item.title}</h2>
              <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">{item.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </article>
  </PublicLayout>
);

// 8. Contracts Page
export const ContractsPage: React.FC = () => (
  <PublicLayout
    activePath="/contracts"
    header={
      <PublicHeader
        eyebrow="Contracts"
        title="Freelance Contracts with a Documented Acceptance Trail"
        description="Protect your freelance work, intellectual property (IP), milestone timelines, and payment schedules before starting production."
      />
    }
  >
    <SEOMeta
      title="Freelance Contracts & Signature Audit Trails | Ujrat"
      description="Create freelance agreements in India with a tamper-evident signature audit trail: signer name, UTC timestamp, and IP address."
      canonicalPath="/contracts"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getLegalLegislationSchema(
          'Information Technology Act, 2000',
          'Section 10A',
          'Legal context for contracts formed through electronic records in India.'
        ),
        getTechArticleSchema(
          'Freelance Contract Acceptance Records in India',
          'What a signature audit trail records, and what it does not replace, for freelance agreements in India.',
          '/contracts'
        ),
      ]}
    />
    <article className="space-y-10">
      <Reveal>
        <div className="bento-cobalt-card p-6 sm:p-8 space-y-3">
          <span className="relative z-10 inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-semibold text-white">
            What Ujrat records
          </span>
          <p className="relative z-10 text-[14px] text-white/90 leading-[1.7] m-0">
            Section 10A of the Information Technology Act, 2000 recognises contracts formed through electronic records in India. Ujrat supports that by recording a signature acceptance trail for each agreement: the signer's name, a UTC timestamp, and the IP address of the signing session. The record is written to an append-only table that rejects edits and deletions, so it cannot be altered from the application afterwards. This is evidence of who accepted which terms and when. It is not a certifying-authority digital signature (Aadhaar eSign or DSC), and enforceability of any individual agreement still depends on its terms, stamp duty, and the facts of the dispute.
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: FileSignature,
            title: 'Documented Acceptance',
            desc: 'Each acceptance captures who signed, when, and from which session, giving both sides the same record.',
          },
          {
            icon: Lock,
            title: 'Append-Only Audit Trail',
            desc: "Every signature event logs the signer's name, IP address, and timestamp into an append-only PostgreSQL table that rejects edits and deletions.",
          },
          {
            icon: ShieldCheck,
            title: 'Scope Creep Defense',
            desc: 'Clearly defined milestones, revision limits, and kill-fees ensure you get paid fairly for all billable engineering and design revisions.',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <Reveal key={item.title} delayMs={idx * 75}>
              <div className="h-full p-6 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3 transition-all hover:border-primary/35 hover:shadow-md">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[5px] bg-primary-subtle text-primary">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h2 className="text-[16px] font-semibold text-[#111827] m-0">{item.title}</h2>
                <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">{item.desc}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </article>
  </PublicLayout>
);

// 9. Documentation Page
export const DocsPage: React.FC = () => (
  <PublicLayout
    activePath="/docs"
    header={
      <PublicHeader
        eyebrow="Resources"
        title="Workspace & Platform Guide"
        description="How Ujrat structures client workflows, Indian GST & TDS calculations, direct UPI verification, and zero-auth client portals."
      />
    }
  >
    <SEOMeta
      title="Workspace & Platform Documentation | Ujrat"
      description="Product and architecture guide for Ujrat: project lifecycle, Indian GST & TDS engine, direct UPI QR & UTR verification, zero-auth portals, and Supabase RLS isolation."
      canonicalPath="/docs"
    />
    <JSONLD
      schema={[
        getOrganizationSchema(),
        getTechArticleSchema(
          'Ujrat Workspace & Platform Guide',
          'Product and architecture guide for Ujrat: client portals, Indian GST & TDS calculation, direct UPI verification, and Row-Level Security.',
          '/docs'
        ),
      ]}
    />
    <article className="mx-auto max-w-4xl space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Reveal>
          <div className="h-full p-6 sm:p-7 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
            <h2 className="text-[17px] font-semibold text-[#111827] m-0">
              1. Workspace Lifecycle
            </h2>
            <ol className="list-decimal pl-5 space-y-2 text-[13.5px] text-[#4B5563] leading-relaxed m-0">
              <li>Configure your registered Indian state, optional GSTIN, tax scheme, LUT details, and UPI ID (VPA) in Settings.</li>
              <li>Add clients with their billing state, country, and GSTIN so place-of-supply rules resolve automatically.</li>
              <li>Create a project to draft proposals, send digital agreements, issue GST invoices, and upload final deliverables.</li>
              <li>Share the project&apos;s private expiring portal link with your client—no client account required.</li>
            </ol>
          </div>
        </Reveal>

        <Reveal delayMs={75}>
          <div className="h-full p-6 sm:p-7 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
            <h2 className="text-[17px] font-semibold text-[#111827] m-0">
              2. Tax, Currency &amp; Payments
            </h2>
            <ul className="space-y-2 text-[13.5px] text-[#4B5563] leading-relaxed m-0 pl-4 list-disc">
              <li>Routes intra-state (CGST + SGST), inter-state (IGST), SEZ, and zero-rated export (LUT) supplies across 40 Indian state/UT GST codes.</li>
              <li>Supports TDS tracking (Sections 194J, 194J Technical, 194C, 194H, 194Q) and 7 billing currencies (INR, USD, EUR, GBP, AED, SGD, JPY) with INR ledger conversion.</li>
              <li>Generates NPCI-compliant <code className="text-primary text-[12px] bg-primary-subtle px-1.5 py-0.5 rounded">upi://pay</code> QR codes on portals and printable invoices, with 12-digit UTR claim logging and GSTR-1 CSV export.</li>
            </ul>
          </div>
        </Reveal>
      </div>

      <Reveal delayMs={120}>
        <div className="p-6 sm:p-8 border border-[#E6E9EF] bg-[#FAFBFD] rounded-[6px] space-y-3">
          <h2 className="text-[17px] font-semibold text-[#111827] m-0">
            3. Hosting &amp; Security Architecture
          </h2>
          <p className="text-[13.5px] text-[#4B5563] leading-relaxed m-0">
            Ujrat is a proprietary hosted application built with React 19, TypeScript, Vite, and Tailwind CSS v4 on Cloudflare Pages, backed by Supabase PostgreSQL, Deno edge functions, and private Storage buckets. Every workspace query is enforced by Row-Level Security (RLS), zero-auth client portals read only through expiring token-gated <code className="text-primary text-[12px] bg-primary-subtle px-1.5 py-0.5 rounded">SECURITY DEFINER</code> RPCs, and final deliverables stay locked behind short-lived signed URLs until all issued project invoices are paid.
          </p>
        </div>
      </Reveal>
    </article>
  </PublicLayout>
);

// 10. Contact Page
export const ContactPage: React.FC = () => (
  <PublicLayout
    activePath="/contact"
    header={
      <PublicHeader
        eyebrow="Support"
        title="Get in Touch"
        description="Have questions about GST invoicing, UPI integration, or platform features? We are here to help."
      />
    }
  >
    <SEOMeta
      title="Contact & Community Support | Ujrat"
      description="Connect with the Ujrat team for assistance, developer feedback, and product support."
      canonicalPath="/contact"
    />
    <JSONLD schema={[getOrganizationSchema()]} />
    <article className="mx-auto max-w-xl">
      <div className="p-8 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col items-center gap-4 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[14px] font-semibold text-[#111827] m-0">Direct Support Email</p>
          <p className="text-[13px] text-[#6B7280] mt-1 m-0">
            We respond within one business day across India (IST).
          </p>
        </div>
        <a
          href="mailto:contact@ninety5.in"
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:underline underline-offset-4"
        >
          contact@ninety5.in <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  </PublicLayout>
);

// 11. Status Page
export const StatusPage: React.FC = () => (
  <PublicLayout
    activePath="/status"
    header={
      <PublicHeader
        eyebrow="Status"
        title="Service Status"
        description="Ujrat runs on managed Cloudflare and Supabase infrastructure. Report an outage or degraded service to contact@ninety5.in."
      />
    }
  >
    <SEOMeta
      title="Service Status | Ujrat"
      description="Ujrat service status information and how to report an outage."
      canonicalPath="/status"
    />
    <JSONLD schema={[getOrganizationSchema()]} />
    <article className="mx-auto max-w-3xl space-y-6">
      <div className="p-5 border border-[#BBF7D0] bg-[#ECFDF5] rounded-[6px] flex items-start gap-3">
        <Activity className="h-5 w-5 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
        <span className="text-[14px] font-medium text-[#15803D] leading-relaxed">
          No platform-wide incidents are currently known. If something is not working for your account, email contact@ninety5.in with the time and page involved so we can investigate.
        </span>
      </div>
    </article>
  </PublicLayout>
);

// 12. FAQ Page
export const FAQPage: React.FC = () => {
  const faqData = [
    {
      q: 'Is Ujrat really 100% free with no hidden charges?',
      a: 'Yes. Ujrat is completely free. There are zero monthly subscription charges, zero feature paywalls, and zero transaction processing fees on UPI payouts.',
    },
    {
      q: 'How does zero-fee UPI payout differ from standard payment gateways?',
      a: 'Traditional payment gateways (like Razorpay, Stripe, or PayPal) charge 2% to 4% plus GST per transaction and hold funds for T+2 days. Ujrat generates direct UPI deep links and dynamic QR codes that route payments peer-to-peer (P2P/P2M) directly to your linked bank account with direct settlement and 0% gateway commission.',
    },
    {
      q: 'Does Ujrat automatically calculate intra-state vs. inter-state GST?',
      a: "Yes. Based on your registered Indian state and your client's place of supply, Ujrat automatically splits tax into CGST + SGST for intra-state transactions, applies IGST for inter-state clients, supports SEZ and zero-rated export (LUT) invoices, tracks TDS sections (194J, 194C, 194H, 194Q), and exports GSTR-1 CSV reports with integer paise rounding.",
    },
    {
      q: 'Are digital contracts signed on Ujrat legally binding in India?',
      a: "Ujrat records a timestamped acceptance trail: the signer's name, UTC timestamp, and IP address, stored in an append-only table that rejects edits and deletions. That documents who accepted which terms and when. Whether a specific agreement is enforceable depends on its terms and applicable stamp duty; Ujrat does not provide certifying-authority digital signatures.",
    },
    {
      q: 'How does the deliverables escrow file protection work?',
      a: 'Uploaded project deliverables are stored in private storage buckets. The client portal shows the deliverable list, while signed download links remain blocked until all issued project invoices are paid.',
    },
    {
      q: 'Can I deploy Ujrat on my own infrastructure?',
      a: 'No. Ujrat is a proprietary product offered as a hosted service only; there is no self-hosted or source-available edition.',
    },
  ];

  return (
    <PublicLayout
      activePath="/faq"
      header={
        <PublicHeader
          eyebrow="FAQ"
          title="Frequently Asked Questions"
          description="Everything you need to know about Ujrat's free freelance invoicing, GST compliance, and zero-fee UPI payouts."
        />
      }
    >
      <SEOMeta
        title="Freelance Invoicing & Tax FAQs — GST, UPI, Contracts | Ujrat"
        description="Frequently asked questions about Indian freelance invoicing, CGST/SGST/IGST tax rates, zero-fee UPI QR codes, and digital contracts."
        canonicalPath="/faq"
      />
      <JSONLD schema={[getOrganizationSchema(), getFAQSchema(faqData)]} />
      <article className="mx-auto max-w-3xl space-y-6">
        <div className="divide-y divide-[#EAECEF] border-y border-[#EAECEF]">
          {faqData.map((faq, idx) => (
            <details key={idx} className="group py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 text-[15px] font-semibold text-[#111827] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 group-hover:text-primary transition-colors">
                <span>{faq.q}</span>
                <span className="transition-transform group-open:rotate-180">
                  <ChevronRight className="h-4 w-4 text-[#6B7280] rotate-90 shrink-0" />
                </span>
              </summary>
              <p className="mt-3 mb-0 pr-8 text-[13.5px] text-[#4B5563] leading-relaxed">{faq.a}</p>
            </details>
          ))}
        </div>
      </article>
    </PublicLayout>
  );
};

// 13. Use Cases Page
export const UseCasesPage: React.FC = () => (
  <PublicLayout
    activePath="/use-cases"
    header={
      <PublicHeader
        eyebrow="Use Cases"
        title="Workflows built for independent work"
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
            desc: 'Reuse saved client billing profiles and SAC codes (998314 / 998313) so recurring invoices calculate CGST + SGST or IGST accurately with zero manual spreadsheets.',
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
export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <PublicLayout activePath="/404">
      <SEOMeta
        title="404 — Page Not Found"
        description="The requested page could not be found on Ujrat."
        canonicalPath="/404"
      />
      <div className="text-center py-12 sm:py-16 space-y-5">
        <span className="inline-flex items-center rounded-full border border-[#E6E9EF] bg-[#FAFBFD] px-3 py-1 text-[12px] font-semibold text-[#6B7280]">
          Error 404
        </span>
        <h1 className="font-editorial text-6xl sm:text-7xl font-normal text-[#111827] m-0 leading-none">
          404
        </h1>
        <h2 className="text-[19px] font-semibold text-[#111827] m-0">Page Not Found</h2>
        <p className="text-[14px] text-[#4B5563] max-w-md mx-auto m-0 leading-relaxed">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="primary"
            size="md"
            className="rounded-[3px]"
            onClick={() => void navigate('/')}
            icon={<ArrowLeft className="h-4 w-4" />}
          >
            Back to Homepage
          </Button>
          <Link
            to="/use-cases/"
            className="inline-flex h-9 items-center justify-center rounded-[3px] border border-[#E6E9EF] bg-white px-4 text-[13px] font-medium text-[#111827] hover:bg-[#FAFBFD] transition-colors"
          >
            Explore Use Cases
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
};
