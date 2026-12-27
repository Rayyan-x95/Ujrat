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
        description="Last updated: December 27, 2026"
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
          'Data fiduciary standards, purpose limitation, retention, and data principal privacy rights for Indian freelance workspace accounts.'
        ),
      ]}
    />
    <article className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          1. Scope, Roles &amp; DPDP Act 2023 Alignment
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat (operated at{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">
            ujrat.ninety5.in
          </code>
          ) is designed in alignment with the Digital Personal Data Protection (DPDP) Act, 2023 and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 of India. For freelancer account, authentication, and workspace billing setup data, Ujrat acts as a Data Fiduciary. For personal data about your clients that you upload, store, or collect through your workspace or zero-auth client portals, you act as the Data Fiduciary and Ujrat acts strictly as your Data Processor—meaning you confirm you have provided appropriate notice and obtained a valid lawful basis before adding client details or sharing portal links. We do not sell, rent, or disclose your workspace or client data to third-party advertisers or data brokers.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          2. Information We Collect &amp; Purpose Limitation
        </h2>
        <ul className="space-y-2.5 text-[14px] text-[#4B5563] leading-[1.7] m-0 pl-5 list-disc">
          <li>
            <strong className="text-[#111827]">Account &amp; Business Profile:</strong> Name, email address, hashed password credentials, business name, registered Indian state, office address, phone number, GSTIN, tax scheme, LUT number and expiry date, default TDS section, bank account details (bank name, account number, IFSC), and UPI VPA—strictly required for authentication, statutory GST/TDS invoicing, and generating dynamic UPI payment QR codes. Issued invoices retain an immutable snapshot of supplier, client, and payment details as they existed when issued.
          </li>
          <li>
            <strong className="text-[#111827]">Client, Project &amp; Transaction Data:</strong> Client names, emails, phone/WhatsApp numbers, addresses, GSTINs, PANs (if entered), SEZ/country status, project briefs, proposals, contracts, deliverables, invoice line items, 12-digit UPI UTR references, optional payment screenshot URLs, and payment remarks.
          </li>
          <li>
            <strong className="text-[#111827]">Stripe Connect &amp; Card Payment Metadata:</strong> If you connect a Stripe account to accept card payments, Ujrat stores your Stripe connected account identifier, onboarding status (details submitted, charges enabled, payouts enabled), account country, default currency, and invoice payment or refund status received through Stripe webhooks. Card numbers, CVV, bank account credentials, and identity/KYC documents are collected and stored directly by Stripe and are never received or stored by Ujrat.
          </li>
          <li>
            <strong className="text-[#111827]">Contract Electronic Acceptance Evidence:</strong> When a client or user accepts an agreement, Ujrat records the signer&apos;s legal name, signature image (drawn or rendered), signature type, UTC timestamp, and server-derived IP address in an append-only audit table.
          </li>
          <li>
            <strong className="text-[#111827]">Security, Rate Limiting &amp; First-Party Analytics:</strong> Server-side rate-limiting logs (IP address, portal token hash, or user ID), portal view timestamps, and minimal first-party product events (such as page path with portal tokens redacted, HTTP referrer, UTM parameters, and a rotating 90-day anonymous browser ID). Ujrat uses no third-party advertising trackers.
          </li>
        </ul>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          3. Browser Storage &amp; No Advertising Cookies
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat does not place third-party advertising or cross-site tracking cookies. The web application uses browser{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">localStorage</code>{' '}
          and{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">sessionStorage</code>{' '}
          strictly for essential authentication session tokens, user interface preferences (theme, sidebar state, onboarding banner dismissal), temporary 30-minute workspace query caching (cleared on sign-out), and a first-party anonymous analytics identifier rotated every 90 days.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          4. Infrastructure Sub-Processors &amp; Cross-Border Transfers
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          To operate the hosted platform, Ujrat relies on vetted infrastructure sub-processors and payment partners: <strong>Cloudflare</strong> (frontend hosting, TLS/CDN edge delivery, and optional Turnstile bot verification on authentication forms), <strong>Supabase</strong> (PostgreSQL database, user authentication, edge functions, and private file storage), <strong>Resend</strong> (transactional authentication and invoice delivery emails), <strong>Sentry</strong> (optional runtime error diagnostics when enabled, with private portal tokens scrubbed prior to transmission), and <strong>Stripe</strong> (card payment processing and freelancer onboarding). When a freelancer enables card payments, Stripe processes those payments directly on the freelancer&apos;s own Stripe Connect account: the freelancer is the merchant of record, card and bank details are collected and stored directly by Stripe under Stripe&apos;s own privacy policy, and Ujrat does not receive, hold, or settle card funds. Stripe also collects identity verification data directly from the freelancer during onboarding. Depending on cloud region availability, data may be processed in India or other jurisdictions not restricted by the Government of India under Section 16 of the DPDP Act, 2023, subject to contractual security safeguards.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          5. Data Retention &amp; Statutory Record Keeping
        </h2>
        <ul className="space-y-2 text-[14px] text-[#4B5563] leading-[1.7] m-0 pl-5 list-disc">
          <li>
            <strong className="text-[#111827]">Operational &amp; Analytics Logs:</strong> Activity logs, email logs, tax/payment audit logs, upload logs, and first-party analytics events are automatically purged after <strong>18 months</strong>.
          </li>
          <li>
            <strong className="text-[#111827]">Portal Access Tokens:</strong> Stored as cryptographic SHA-256 hashes and capped at a maximum lifetime of <strong>90 days</strong> unless rotated or revoked earlier.
          </li>
          <li>
            <strong className="text-[#111827]">Statutory Tax &amp; Executed Agreement Records:</strong> Issued GST invoices, financial audit trails, and append-only contract acceptance records are retained for applicable Indian statutory limitation and tax audit periods (generally <strong>6 to 8 years</strong> under the CGST Act, 2017 and Income-tax Act, 1961), after which they are anonymized or deleted.
          </li>
        </ul>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          6. Data Principal Rights, Security &amp; Breach Notice
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          All workspace data is strictly isolated using PostgreSQL Row-Level Security (RLS) policies, and private deliverables remain locked behind short-lived signed URLs. Under the DPDP Act, 2023, you have the right to: (a) access information about your personal data processed by us; (b) correct or update inaccurate profile and business details in Settings; (c) export your workspace records (full JSON archive and GSTR-1 CSV) from Settings; (d) withdraw consent and request erasure of non-statutory personal data by emailing{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">
            contact@ninety5.in
          </code>{' '}
          (subject to mandatory statutory GST retention and append-only contract audit integrity); and (e) nominate another individual to exercise your rights in the event of death or incapacity (Section 14, DPDP Act 2023). In the event of a personal data breach, we will notify affected users and the Data Protection Board of India in accordance with Section 8(6) of the DPDP Act, 2023.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          7. Children&apos;s Privacy
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat is a commercial billing and workflow platform intended strictly for individuals aged 18 years or older with capacity to contract. We do not knowingly collect or process personal data of children under 18.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          8. Statutory Grievance Redressal &amp; Escalation
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          In accordance with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the DPDP Act, 2023, you may contact our designated Grievance Officer regarding any privacy, consent withdrawal, nomination, or data integrity request at{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">
            contact@ninety5.in
          </code>
          . We acknowledge grievances promptly and resolve them within statutory timelines. Unresolved grievances may be escalated to the Data Protection Board of India pursuant to applicable rules.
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
        description="Last updated: December 27, 2026"
      />
    }
  >
    <SEOMeta
      title="Terms of Service"
      description="Ujrat Terms of Service and legal usage agreement under the Indian Information Technology Act 2000 and Indian Contract Act 1872."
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
          1. Acceptance of Terms &amp; Eligibility
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          These Terms of Service (&ldquo;Terms&rdquo;) constitute a legally binding electronic agreement under the Indian Contract Act, 1872 and the Information Technology Act, 2000 between you (&ldquo;User&rdquo;) and the operator of Ujrat (
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">
            ujrat.ninety5.in
          </code>
          ). By creating a workspace, accessing a client portal, or using any feature of Ujrat, you confirm that you are at least 18 years of age, legally competent to contract, and—if acting on behalf of a sole proprietorship, partnership, LLP, or company—duly authorized to bind that entity.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          2. Proprietary Software &amp; Intellectual Property
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat is a proprietary, closed-source commercial software product offered exclusively as a managed hosted service. It is not open-source and no self-hosted, source-available, or redistribution rights are granted. Subject to these Terms, Ujrat grants you a limited, non-exclusive, non-transferable, revocable license to access and use the hosted platform for your legitimate freelance or business operations. All rights, title, and interest in the software, source code, architecture, UI, trademarks, logos, and documentation belong exclusively to Ujrat (ninety5.in). You may not copy, modify, distribute, sublicense, sell, frame, scrape, reverse-engineer, decompile, or attempt to extract the source code of any part of the platform. You retain ownership of all client records, proposals, contracts, invoices, and deliverables you upload (&ldquo;Workspace Content&rdquo;), and grant Ujrat a limited license to host, process, and display such content solely to provide the service.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          3. Account Security &amp; Private Client Portal Links
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          You are responsible for maintaining the confidentiality of your login credentials (including enforcing a strong password of at least 12 characters) and for all activities under your workspace. Client portal links provide token-based access to project proposals, agreements, invoices, and payment-gated deliverables without requiring the client to create an account. You are solely responsible for transmitting portal links only to authorized recipients and for rotating and revoking compromised links using the &ldquo;New Link&rdquo; control in your workspace.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          4. Acceptable Use &amp; Statutory Integrity
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          In compliance with Rule 3(1)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, you agree not to use Ujrat to host, generate, upload, or transmit any unlawful, fraudulent, defamatory, infringing, obscene, or malicious content—including fictitious GST tax invoices, fake input tax credit claims, money-laundering schemes, unsolicited commercial spam, or malware. You further agree not to probe, bypass, or interfere with Row-Level Security (RLS), rate limits, CAPTCHA checks, or storage access controls.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          5. Disclaimer of Legal, Tax &amp; Accounting Advice
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat provides workflow software, GST/TDS arithmetic helpers, and document scaffolding. Ujrat is not a law firm, Chartered Accountant firm, tax practitioner, or GST Suvidha Provider (GSP), and does not provide formal legal, tax, or regulatory advice. You remain solely responsible for verifying your GSTIN, client GSTINs, HSN/SAC codes, tax rates, LUT validity/expiry, reverse-charge applicability, TDS sections (such as 194J/194C), e-Invoicing (IRN/QR) or e-Way Bill requirements where applicable, and timely filing of GSTR-1, GSTR-3B, and income tax returns with Indian tax authorities.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          6. Direct UPI Payments, Stripe Connect Card Payments &amp; No Financial Intermediation
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Ujrat is not a bank, NBFC, payment aggregator, payment gateway, or regulated escrow agent under the Payment and Settlement Systems Act, 2007. Dynamic UPI QR codes and deep links initiate direct peer-to-peer or merchant transfers via NPCI UPI rails strictly between your client&apos;s UPI app and your designated bank account/VPA; Ujrat never receives, holds, intermediates, or settles funds. Settlement timing, bank failures, incorrect VPA entries, chargebacks, or payment disputes are solely between you, your client, and the respective banks or UPI providers. UTR references submitted on the portal are self-attested and verified at your own discretion. Where you enable card payments through Stripe Connect, card payments are processed directly by Stripe on your own connected Stripe account: you are the sole merchant of record and seller of the underlying services, and Ujrat is not a party to the card transaction. Stripe&apos;s processing fees and applicable taxes are deducted by Stripe from your Stripe balance or payouts; Ujrat charges 0% commission on card payments and never receives, holds, or settles card funds. Card payments are available only when your Stripe account is charges-enabled, the invoice currency is supported by Stripe, and the amount meets the applicable minimum. You are solely responsible for refunds, chargebacks, disputes, receipts, customer service, and taxes on your card sales. References to &ldquo;deliverable escrow&rdquo; or &ldquo;invoice-gated downloads&rdquo; describe technical access control over uploaded digital files in cloud storage—not holding money in financial escrow.
        </p>
      </section>

      <section id="cancellation-refund-policy" className="space-y-3 border-b border-[#EAECEF] pb-6 scroll-mt-24">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          7. Cancellation &amp; Refund Policy
        </h2>
        <div className="space-y-3 text-[14px] text-[#4B5563] leading-[1.7]">
          <p className="m-0">
            <strong className="text-[#111827]">Ujrat platform:</strong> Ujrat is free to use and charges no subscription fees or commission, so there is nothing to cancel or refund on Ujrat. You may stop using the service at any time and export your workspace data from Settings.
          </p>
          <p className="m-0">
            <strong className="text-[#111827]">Freelancer services and card payments:</strong> Cancellations, refunds, and disputes for services or deliverables purchased by a client are governed by the separate agreement between the freelancer and the client. The freelancer is the merchant of record and may issue a full or partial refund only through their own Stripe Dashboard. Approved refunds are sent by Stripe to the client&apos;s original payment method and typically take 5&ndash;10 business days to appear after Stripe processes the refund, depending on the issuing bank. Stripe&apos;s processing fees (and applicable taxes) may not be returned by Stripe and are borne by the freelancer. Ujrat cannot initiate, approve, or reverse card payments or refunds because it never receives or holds funds and does not control the freelancer&apos;s Stripe account.
          </p>
          <p className="m-0">
            <strong className="text-[#111827]">Client requests and billing errors:</strong> Clients seeking a cancellation, refund, receipt, or clarification about a card charge should contact the freelancer directly first. Unauthorized or unrecognized card charges may also be raised with the card-issuing bank or through Stripe&apos;s dispute process. Ujrat does not receive or store card details and cannot reverse a card charge. Questions about Ujrat&apos;s free workspace or these Terms can be sent to{' '}
            <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">contact@ninety5.in</code>.
          </p>
        </div>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          8. Digital Acceptance, Evidentiary Boundaries &amp; Stamp Duty
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          Contracts and project proposals executed via Ujrat log electronic acceptance metadata, signer names, IP addresses, and UTC timestamps in an append-only record to assist in establishing an evidentiary trail under Section 10A of the Information Technology Act, 2000 and Sections 61 and 63 of the Bharatiya Sakshya Adhiniyam, 2023. Ujrat is not a Certifying Authority and does not issue Aadhaar eSign or Digital Signature Certificates (DSC). The validity and enforceability of any agreement remain subject to mutual assent, lawful consideration, signatory authority, and payment of any applicable stamp duty under the Indian Stamp Act, 1899 or relevant state stamp laws.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          9. Free Service, Availability, Modifications &amp; Termination
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          The core Ujrat workspace is currently offered free of charge on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis without any uptime or service-level guarantee. Ujrat reserves the right to modify, suspend, or discontinue any feature, limit abusive usage, or terminate accounts that violate these Terms or applicable law. You are encouraged to periodically export your workspace JSON backup and GSTR-1 CSV records from Settings.
        </p>
      </section>

      <section className="space-y-3 border-b border-[#EAECEF] pb-6">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          10. Limitation of Liability &amp; Indemnification
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          To the maximum extent permitted under Indian law, Ujrat and its operators shall not be liable for any indirect, incidental, special, consequential, or punitive damages, loss of revenue, tax penalties, interest, client non-payment, or data loss arising from your use of the platform. In no event shall Ujrat&apos;s aggregate liability exceed the fees paid by you to Ujrat during the twelve (12) months preceding the claim (or INR 1,000 for free-tier accounts). You agree to indemnify and hold harmless Ujrat and its operators from any third-party claims, tax demands, regulatory penalties, or disputes arising out of your Workspace Content, invoices, agreements, deliverables, or violation of these Terms or applicable law.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold text-[#111827] m-0">
          11. Governing Law, Jurisdiction &amp; Grievance Contact
        </h2>
        <p className="text-[14px] text-[#4B5563] leading-[1.7] m-0">
          These Terms are governed by and construed in accordance with the laws of India, without regard to conflict-of-law principles, and subject to the exclusive jurisdiction of the competent courts in India. Legal notices and user grievances may be addressed to our Grievance Officer at{' '}
          <code className="text-primary text-[12.5px] bg-primary-subtle px-1.5 py-0.5 rounded">
            contact@ninety5.in
          </code>
          , +91 63696 12671, or No 7, Jameelabad 2nd Street, Melvisharam 632509, Tamil Nadu, India.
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
        description="Database-level data isolation, invoice-gated file delivery, and tamper-evident audit logs for freelancers."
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
            title: 'Invoice-Gated Deliverable Vault',
            desc: 'Source code and creative assets are locked in private storage buckets with short-lived signed download gating until issued project invoices clear (file access control only; Ujrat never holds funds).',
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
