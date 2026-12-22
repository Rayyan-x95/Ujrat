import React from 'react';
import {
  SEOMeta,
} from '@/shared/ui/SEOMeta';
import {
  JSONLD,
  getOrganizationSchema,
  getTechArticleSchema,
  getLegalLegislationSchema,
  getHowToSchema,
} from '@/shared/ui/JSONLD';
import {
  Reveal,
} from '@/features/landing/components/MotionPrimitives';
import {
  ShieldCheck,
  Lock,
  FileSignature,
} from 'lucide-react';

import { PublicLayout, PublicHeader } from './PublicLayout';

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
        title="Freelance Invoicing, GST & UPI Platform Guide"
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
