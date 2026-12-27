import React from 'react';
import {
  Link,
  useNavigate,
} from 'react-router-dom';
import {
  SEOMeta,
} from '@/shared/ui/SEOMeta';
import {
  JSONLD,
  getOrganizationSchema,
  getFAQSchema,
} from '@/shared/ui/JSONLD';
import {
  Button,
} from '@/shared/ui/Button';
import {
  ArrowLeft,
  ArrowUpRight,
  Activity,
  Mail,
  ChevronRight,
} from 'lucide-react';

import { PublicLayout, PublicHeader } from './PublicLayout';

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
      description="Contact the Ujrat team for product support, registered business address, phone number, and card payment questions."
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
      <div className="mt-4 p-6 border border-[#E6E9EF] bg-white rounded-[6px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3 text-[13px] text-[#4B5563] leading-relaxed">
        <p className="text-[13.5px] font-semibold text-[#111827] m-0">Registered business details</p>
        <p className="m-0">
          <strong className="text-[#111827]">Ujrat</strong> (operated by Mohammed Rayyan M)
          <br />
          No 7, Jameelabad 2nd Street
          <br />
          Melvisharam 632509, Tamil Nadu, India
        </p>
        <p className="m-0">
          Phone:{' '}
          <a
            href="tel:+916369612671"
            className="font-semibold text-primary hover:underline underline-offset-4"
          >
            +91 63696 12671
          </a>
        </p>
        <p className="m-0">
          For card payment and refund questions, see our{' '}
          <Link
            to="/terms/#cancellation-refund-policy"
            className="font-semibold text-primary hover:underline underline-offset-4"
          >
            Cancellation &amp; Refund Policy
          </Link>
          .
        </p>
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
      q: 'How does invoice-gated deliverable protection work?',
      a: 'Uploaded project deliverables are stored in private storage buckets. The client portal shows the deliverable list, while signed download links remain blocked until all issued project invoices are paid. This is technical file-access gating only; Ujrat never holds funds in financial escrow.',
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
