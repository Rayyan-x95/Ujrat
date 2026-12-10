import React from 'react';
import {
  SEOMeta,
} from '@/shared/ui/SEOMeta';
import {
  JSONLD,
  getOrganizationSchema,
  getTechArticleSchema,
  getLegalLegislationSchema,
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
