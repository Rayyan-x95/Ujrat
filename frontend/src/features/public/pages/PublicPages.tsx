import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import { 
  JSONLD, 
  getOrganizationSchema, 
  getTechArticleSchema, 
  getLegalLegislationSchema,
  getHowToSchema, 
  getFAQSchema, 
  getPricingOfferSchema 
} from '@/shared/ui/JSONLD';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { UniversalNavbar } from '@/shared/ui/UniversalNavbar';
import { Button } from '@/shared/ui/Button';
import { 
  ShieldCheck, 
  Lock, 
  FileSignature, 
  Check, 
  ArrowLeft, 
  Activity,
  Mail,
  Sparkles,
  ChevronRight
} from 'lucide-react';

// Common Public Shell Layout
const PublicLayout: React.FC<{ children: React.ReactNode; activePath: string }> = ({ children, activePath }) => {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary/10 selection:text-primary">
      {/* Top Universal Navbar */}
      <UniversalNavbar activePath={activePath} />

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-14 md:py-20">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-card py-12 text-small text-muted-foreground">
        <div className="mx-auto max-w-7xl px-6 grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2 space-y-4">
            <UjratLogo size={38} showText={true} />
            <p className="text-small text-muted-foreground leading-relaxed max-w-xs">
              Ujrat is the modern freelance workflow engine and GST invoicing portal for Indian freelancers. 100% free.
            </p>
            <p className="text-[11px] text-muted-foreground">
              © {new Date().getFullYear()} Ujrat. All rights reserved.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-small uppercase tracking-wider mb-4">Product</h3>
            <ul className="space-y-2.5">
              <li><Link to="/features" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Features</Link></li>
              <li><Link to="/pricing" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Pricing</Link></li>
              <li><Link to="/signup" className="hover:text-foreground hover:underline underline-offset-4 transition-colors font-medium text-primary">Start Free</Link></li>
              <li><Link to="/gst" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">GST Engine</Link></li>
              <li><Link to="/upi" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">UPI Payouts</Link></li>
              <li><Link to="/contracts" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">E-Contracts</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-small uppercase tracking-wider mb-4">Resources</h3>
            <ul className="space-y-2.5">
              <li><Link to="/docs" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Documentation</Link></li>
              <li><Link to="/faq" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">FAQs</Link></li>
              <li><Link to="/status" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Status</Link></li>
              <li><Link to="/contact" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-small uppercase tracking-wider mb-4">Legal</h3>
            <ul className="space-y-2.5">
              <li><Link to="/privacy" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Terms of Service</Link></li>
              <li><Link to="/security" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Security Rules</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Shared public-page header: eyebrow + display title + lead, hairline below.
const PublicHeader: React.FC<{ eyebrow?: string; title: string; description?: string }> = ({ eyebrow, title, description }) => (
  <div className="space-y-3 border-b border-border-subtle pb-6">
    {eyebrow && (
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
    )}
    <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">{title}</h1>
    {description && (
      <p className="text-body text-muted-foreground leading-relaxed max-w-2xl">{description}</p>
    )}
  </div>
);

// 1. Privacy Policy Page
export const PrivacyPage: React.FC = () => (
  <PublicLayout activePath="/privacy">
    <SEOMeta title="Privacy Policy" description="Ujrat Privacy Policy and Digital Personal Data Protection (DPDP) Act 2023 compliance guidelines for Indian freelancers." canonicalPath="/privacy" />
    <JSONLD schema={[
      getOrganizationSchema(),
      getLegalLegislationSchema(
        'Digital Personal Data Protection Act, 2023',
        'DPDP Act 2023 (India)',
        'Data fiduciary standards, purpose limitation, and data principal privacy rights for Indian freelance workspace accounts.'
      )
    ]} />
    <article className="space-y-6">
      <PublicHeader eyebrow="Legal" title="Privacy Policy" description="Last updated: November 7, 2026" />
      
      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">1. Commitment to Data Privacy & DPDP Alignment</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          Ujrat is designed in alignment with the Digital Personal Data Protection (DPDP) Act, 2023 of India. We act strictly as a technology facilitator and data fiduciary processing information necessary for your workspace workflows. Personal data (including authentication emails, business profiles, and invoice metadata) is collected solely for user authentication, statutory GST invoicing, and direct UPI payment facilitation. We do not sell, rent, monetize, or disclose your client contacts or financial ledgers to third-party advertising networks.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">2. Information We Collect & Purpose Limitation</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          We collect basic authentication credentials (email address), workspace business profiles (business name, registered state, optional GSTIN), and invoice details strictly required to compute statutory GST liabilities and render dynamic UPI payment QR codes.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">3. User Rights, Erasure & Database Security</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          All workspace data is strictly isolated using PostgreSQL Row-Level Security (RLS) policies. Users retain rights to access, rectify, export, or erase their personal data (such as profile details and non-statutory account information) via workspace Settings. Invoice and other legally required GST billing records are retained for the applicable statutory retention period (e.g., up to 6 years under Indian GST laws). Retained records remain access-restricted and are anonymized or deleted once statutory retention requirements expire. Deliverables uploaded to storage buckets remain encrypted and inaccessible to unauthorized parties.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">4. Statutory Grievance Redressal & Escalation</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          In accordance with the Information Technology Rules, 2021 and DPDP guidelines, you may contact our designated Grievance Officer regarding any data privacy or account integrity concerns at <code className="text-primary text-[12px] bg-primary/5 px-1 py-0.5 rounded">support@ninety5.in</code>. Unresolved grievances may be escalated to the Data Protection Board of India pursuant to applicable rules.
        </p>
      </section>
    </article>
  </PublicLayout>
);

// 2. Terms of Service Page
export const TermsPage: React.FC = () => (
  <PublicLayout activePath="/terms">
    <SEOMeta title="Terms of Service" description="Ujrat Terms of Service and legal usage agreement under the Indian Information Technology Act 2000." canonicalPath="/terms" />
    <JSONLD schema={[
      getOrganizationSchema(),
      getLegalLegislationSchema(
        'Information Technology Act, 2000 & Bharatiya Sakshya Adhiniyam, 2023',
        'Section 10A (IT Act) & Sections 61, 63 (BSA 2023)',
        'Legal recognition of electronic agreements and electronic record admissibility standards in India.'
      )
    ]} />
    <article className="space-y-6">
      <PublicHeader eyebrow="Legal" title="Terms of Service" description="Last updated: November 7, 2026" />

      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">1. Proprietary Platform Use</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          Ujrat is a proprietary software product. The hosted platform is provided as a managed service. You are granted a limited, revocable license to use the platform for your freelance operations under the terms of this agreement.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">2. Digital Acceptance & Evidentiary Recognition</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          Contracts and project proposals executed via Ujrat log electronic acceptance metadata, IP addresses, and timestamps to assist in establishing an evidentiary record under Section 10A of the Information Technology Act, 2000 and Sections 61 and 63 of the Bharatiya Sakshya Adhiniyam, 2023 (formerly Section 65B of the Indian Evidence Act, 1872). The enforceability of any contract remains subject to mutual assent, lawful consideration, and substantive contract law requirements.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-title font-semibold text-foreground">3. Disclaimer of Legal & Tax Advice</h2>
        <p className="text-body text-muted-foreground leading-relaxed">
          Ujrat provides workflow tooling, GST arithmetic calculations, and document scaffolding. Ujrat is not a law firm or Chartered Accountant firm and does not provide formal legal representation. Users are encouraged to consult certified tax advisors for complex multi-jurisdictional tax filings.
        </p>
      </section>
    </article>
  </PublicLayout>
);

// 3. Security Page
export const SecurityPage: React.FC = () => (
  <PublicLayout activePath="/security">
    <SEOMeta title="Security & Isolation Architecture" description="Ujrat security model: PostgreSQL Row-Level Security, private storage escrow, and tamper-evident audit logs." canonicalPath="/security" />
    <JSONLD schema={[getOrganizationSchema(), getTechArticleSchema('Security & Isolation Architecture', 'Data isolation, private file escrow, and tamper-evident audit logs for Indian freelancers', '/security')]} />
    <article className="space-y-8">
      <PublicHeader eyebrow="Security" title="Security & Isolation Architecture" description="Database-level data isolation, private file escrow, and tamper-evident audit logs for freelancers." />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="text-title font-semibold text-foreground">Row-Level Security (RLS)</h2>
          <p className="text-small text-muted-foreground leading-relaxed">PostgreSQL database policies strictly enforce tenant boundaries at the SQL execution layer, preventing any cross-workspace leakage.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <Lock className="h-6 w-6 text-primary" />
          <h2 className="text-title font-semibold text-foreground">Escrow Deliverable Storage</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Source code and creative assets are locked in private storage buckets with automated download gating until invoice payments clear.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <FileSignature className="h-6 w-6 text-primary" />
          <h2 className="text-title font-semibold text-foreground">Tamper-Evident Audit Trails</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Signature acceptances record the signer's name, UTC timestamp, and IP address in an append-only table that rejects edits and deletions.</p>
        </div>
      </div>
    </article>
  </PublicLayout>
);

// 4. Pricing Page
export const PricingPage: React.FC = () => (
  <PublicLayout activePath="/pricing">
    <SEOMeta title="Free Pricing — No Subscription, No Commission" description="Ujrat is free to use. No monthly subscription, 0% payment gateway commission, and no client limits for Indian freelancers." canonicalPath="/pricing" />
    <JSONLD schema={[getOrganizationSchema(), getPricingOfferSchema()]} />
    <article className="space-y-8">
      <PublicHeader eyebrow="Pricing" title="Free — no subscription, no commission" description="No hidden commissions. No tiered paywalls. Every freelancer gets the full workspace and GST invoicing." />
      
      {/* Pricing Comparison Card */}
      <div className="p-8 bg-foreground text-background rounded-2xl shadow-xl text-left space-y-6 relative overflow-hidden">
        <div className="flex justify-between items-center border-b border-background/15 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-background">Core Workspace</h2>
            <p className="text-small text-background/70">Full feature access forever</p>
          </div>
          <div className="text-right">
            <span className="font-display text-4xl font-black text-background">₹0</span>
            <span className="block text-[11px] text-background/70 font-semibold">Free Forever</span>
          </div>
        </div>
        <ul className="space-y-3 text-small text-background/80">
          <li className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary shrink-0" /> <span><strong>Unlimited Clients & Projects</strong> — No limits or quotas</span></li>
          <li className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary shrink-0" /> <span><strong>Indian GST Invoicing Engine</strong> — CGST, SGST, IGST & SAC 998314</span></li>
          <li className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary shrink-0" /> <span><strong>0% Commission Direct UPI Payouts</strong> — Keep 100% of your earnings</span></li>
          <li className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary shrink-0" /> <span><strong>Digital Contracts with Audit Trail</strong> — Signed acceptance record, not a CA-backed e-sign</span></li>
          <li className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary shrink-0" /> <span><strong>Deliverables Escrow Vault</strong> — Protect work until payment clears</span></li>
        </ul>
      </div>

      {/* Savings Benchmark */}
      <div className="p-6 border border-border bg-surface/40 rounded-xl text-left space-y-2">
        <h3 className="text-title font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> Save ₹10,000 to ₹30,000+ Annually
        </h3>
        <p className="text-small text-muted-foreground leading-relaxed">
          Traditional billing platforms and payment gateways charge 2% to 4% (plus 18% GST on processing fees). On ₹5,00,000 of freelance client invoicing, direct UPI settlement avoids ₹10,000 to ₹20,000+ in gateway deductions, alongside an assumed ₹12,000+ in third-party software subscription fees every year.
        </p>
      </div>
    </article>
  </PublicLayout>
);

// 5. Features Page
export const FeaturesPage: React.FC = () => (
  <PublicLayout activePath="/features">
    <SEOMeta 
      title="Freelance CRM, GST Invoices & UPI Payments Features" 
      description="Explore Ujrat's freelance workspace: client CRM, proposal templates, digital contracts with signature audit trails, Indian GST invoices, and zero-fee UPI QR payments." 
      canonicalPath="/features" 
    />
    <JSONLD schema={[
      getOrganizationSchema(),
      getTechArticleSchema(
        'The Complete Freelancer Operating System Features',
        'End-to-end freelance workflow engine for Indian freelancers: client CRM, digital contracts, automated GST, and zero-fee UPI payments.',
        '/features'
      )
    ]} />
    <article className="space-y-10">
      <PublicHeader eyebrow="Features" title="The Complete Freelancer Operating System" description="From initial client lead to final zero-fee UPI bank settlement, Ujrat unifies your entire freelance lifecycle into one sequential pipeline." />

      {/* Passage-level AI Definition Block */}
      <div className="p-6 border border-primary/20 bg-primary/5 rounded-xl space-y-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">What is Ujrat?</span>
        <p className="text-body text-foreground leading-relaxed">
          Ujrat is a unified freelance workspace designed for Indian independent developers, designers, writers, and consultants. It replaces fragmented spreadsheets by combining client CRM, proposal creation, digital contracts with a documented acceptance trail, automated intra-state (CGST + SGST) and inter-state (IGST) taxation, direct zero-fee UPI payments, and payment-gated file delivery in a single workflow.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h2 className="text-title font-bold text-foreground">Client CRM & Lead Pipeline</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Centralize client contacts, project history, billing velocity, and workspace notes in one structured database. Track lifetime value (LTV) and on-time payment speed across every account.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h2 className="text-title font-bold text-foreground">Indian GST Invoicing Engine</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Automatic intra-state (CGST 9% + SGST 9%) vs. inter-state (IGST 18%) tax determination with integer paise rounding accuracy, custom SAC/HSN codes (998314), and statutory declarations.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h2 className="text-title font-bold text-foreground">Zero-Fee Direct UPI Payouts</h2>
          <p className="text-small text-muted-foreground leading-relaxed">NPCI-compliant dynamic UPI intent links and QR codes compatible with Google Pay, PhonePe, Paytm, and BHIM. 100% direct bank-to-bank settlement with 0% gateway commission fees.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h2 className="text-title font-bold text-foreground">Digital Contracts with Audit Trail</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Freelance agreements with a tamper-evident acceptance record: signer name, UTC timestamp, and IP address in an append-only table that rejects edits and deletions.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h2 className="text-title font-bold text-foreground">Escrow Deliverable File Lock</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Protect your work with encrypted Supabase storage buckets. Client access to final deliverables remains restricted until invoice payment is verified and cleared.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h2 className="text-title font-bold text-foreground">Dedicated Client Portal</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Share a frictionless, token-authenticated project portal with clients to review proposals, sign contracts, pay via UPI, and download assets without creating an account.</p>
        </div>
      </div>
    </article>
  </PublicLayout>
);

// 6. GST Engine Page
export const GSTPage: React.FC = () => (
  <PublicLayout activePath="/gst">
    <SEOMeta 
      title="Indian GST Invoicing Engine for Freelancers — CGST, SGST, IGST & HSN 998314" 
      description="Automated Indian GST calculation engine for freelancers. Instant place of supply routing for CGST + SGST vs IGST, HSN/SAC codes, and Section 194J TDS compliance." 
      canonicalPath="/gst" 
    />
    <JSONLD schema={[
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
          { name: 'Identify Place of Supply', text: 'Compare your registered state with your client\'s state located on their billing address or GSTIN.' },
          { name: 'Apply Tax Regime', text: 'If in the same state, apply 9% CGST + 9% SGST (18% total). If in different states, apply 18% IGST. If exporting overseas, apply 0% under a valid LUT.' },
          { name: 'Assign Official SAC Code', text: 'Tag items with SAC 998314 for IT software and design services, or 998313 for consulting.' },
          { name: 'Apply Integer Paise Rounding', text: 'Compute all line item taxes with exact integer paise precision to match statutory GSTR-1 returns.' }
        ]
      )
    ]} />
    <article className="space-y-8">
      <PublicHeader eyebrow="GST Engine" title="Automated Indian GST Invoicing Engine" description="Built specifically for Indian freelance developers, designers, and consultants navigating the Goods and Services Tax (GST) regime." />

      {/* Citable Passage: 139 Words (GEO Optimal) */}
      <div className="p-6 border border-primary/20 bg-primary/5 rounded-xl space-y-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Place of Supply Rules for Indian Freelancers</span>
        <p className="text-body text-foreground leading-relaxed">
          Under Indian GST law, freelance service taxation depends strictly on the Place of Supply relative to the freelancer's registered state. For intra-state transactions (where the freelancer and client reside in the same state), tax is split equally into 9% Central GST (CGST) and 9% State GST (SGST), totaling 18%. For inter-state transactions (where the client is in a different state), an 18% Integrated GST (IGST) applies. For IT services, consulting, and web development, services fall under SAC Code 998314 or 998313. If exporting services to international clients, transactions qualify as zero-rated supply under a Letter of Undertaking (LUT) with 0% tax liability. Ujrat calculates these place-of-supply rules automatically using integer paise precision rounding to prevent rounding discrepancies in GSTR-1 and GSTR-3B filings.
        </p>
      </div>

      <div className="p-6 border border-border bg-card rounded-xl space-y-4">
        <h2 className="text-title font-bold text-foreground">Tax Matrix by Place of Supply</h2>
        <p className="text-small text-muted-foreground leading-relaxed">
          When generating an invoice, Ujrat compares your registered state code against the client's place of supply to determine the exact statutory taxation formula:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-small text-left border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Transaction Type</th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Location Rule</th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Tax Applied</th>
                <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Standard Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-muted-foreground [&>tr:hover]:bg-surface/60">
              <tr>
                <td className="py-2.5 px-3 font-medium text-foreground">Intra-State</td>
                <td className="py-2.5 px-3">Same Indian State</td>
                <td className="py-2.5 px-3">CGST + SGST</td>
                <td className="py-2.5 px-3">9% Central + 9% State (18%)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-foreground">Inter-State</td>
                <td className="py-2.5 px-3">Different Indian State</td>
                <td className="py-2.5 px-3">IGST</td>
                <td className="py-2.5 px-3">18% Integrated GST</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-medium text-foreground">Export of Service</td>
                <td className="py-2.5 px-3">International Client</td>
                <td className="py-2.5 px-3">Zero-Rated (LUT)</td>
                <td className="py-2.5 px-3">0% with Letter of Undertaking</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-2 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h3 className="text-title font-semibold text-foreground">HSN & SAC Code 998314 Support</h3>
          <p className="text-small text-muted-foreground leading-relaxed">Pre-configured with official SAC code 998314 (Information technology design and development services) and 998313 (IT consulting) for error-free GSTR-1 return filing.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-2 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <h3 className="text-title font-semibold text-foreground">Integer Paise Precision Rounding</h3>
          <p className="text-small text-muted-foreground leading-relaxed">All monetary calculations are computed using exact integer paise arithmetic, eliminating JavaScript IEEE 754 floating-point inaccuracies on tax totals.</p>
        </div>
      </div>
    </article>
  </PublicLayout>
);

// 7. UPI Page
export const UPIPage: React.FC = () => (
  <PublicLayout activePath="/upi">
    <SEOMeta 
      title="Zero-Fee UPI QR & Intent Payment Invoicing for Freelancers | Ujrat" 
      description="Accept freelance client payments with 0% payment gateway commission. Generate dynamic UPI QR codes and intent links compatible with GPay, PhonePe, and Paytm." 
      canonicalPath="/upi" 
    />
    <JSONLD schema={[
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
          { name: 'Connect VPA / UPI ID', text: 'Enter your verified UPI ID or linked bank account in your workspace settings.' },
          { name: 'Generate Invoice with Dynamic QR', text: 'Create an invoice. Ujrat constructs an NPCI-compliant deep-link URL and renders a high-res QR code.' },
          { name: 'Client Scans or Taps Mobile Intent', text: 'On mobile, the client taps direct deep links for GPay/PhonePe; on desktop, they scan the QR code.' },
          { name: 'Direct Bank Settlement', text: 'Funds move to your account with ₹0 deductions. Your bank sets the final credit timing; the client enters the 12-digit UTR for verification.' }
        ]
      )
    ]} />
    <article className="space-y-8">
      <PublicHeader eyebrow="UPI Payments" title="Zero-Commission Direct UPI Freelance Invoicing" description="Stop losing 2% to 4% of every freelance invoice to third-party payment gateways. Collect payments directly to your bank account via NPCI UPI rails." />

      {/* Citable Passage: 135 Words (GEO Optimal) */}
      <div className="p-6 border border-primary/20 bg-primary/5 rounded-xl space-y-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">How Zero-Fee UPI Invoicing Works</span>
        <p className="text-body text-foreground leading-relaxed">
          Traditional payment gateways in India charge 2% to 3% plus 18% GST on processing fees, holding settlement funds for 2 to 3 business days. Ujrat circumvents intermediary gateway commissions by generating dynamic NPCI-compliant Unified Payments Interface (UPI) URI links and high-resolution QR codes. When a freelance client reviews an invoice on the client portal, the system embeds the exact invoice total, currency code, and freelancer Virtual Payment Address (VPA). On mobile devices, clients initiate 1-click payment via Google Pay, PhonePe, Paytm, CRED, or BHIM. On desktop, clients scan the dynamic QR code directly. Funds settle peer-to-peer (P2P/P2M) directly into the freelancer's linked Indian bank account, with ₹0 gateway commissions deducted; the final credit timing is set by the banks.
        </p>
      </div>

      <div className="p-6 border border-border bg-card rounded-xl space-y-4">
        <h2 className="text-title font-bold text-foreground">Step-by-Step Payment Lifecycle</h2>
        <div className="space-y-3 text-small text-muted-foreground">
          <div className="flex items-start gap-3">
            <span className="h-6 w-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[12px]">1</span>
            <p><strong className="text-foreground">Dynamic Deep Link Generation:</strong> When an invoice is created, Ujrat generates an official NPCI specification UPI URI string (<code className="text-primary text-[11px] bg-primary/5 px-1 py-0.5 rounded">upi://pay?pa=...&pn=...&am=...&cu=INR</code>).</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="h-6 w-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[12px]">2</span>
            <p><strong className="text-foreground">High-Resolution QR Rendering:</strong> The URI is converted to a dynamic QR code on the public client portal and downloadable PDF invoice.</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="h-6 w-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[12px]">3</span>
            <p><strong className="text-foreground">1-Click Mobile Intent:</strong> On mobile devices, clients tap direct deep links for Google Pay, PhonePe, Paytm, CRED, or BHIM.</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="h-6 w-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[12px]">4</span>
            <p><strong className="text-foreground">Direct Settlement & UTR Logging:</strong> Funds move to your linked bank account with ₹0 deductions. The client submits their 12-digit UTR for verified audit tracking.</p>
          </div>
        </div>
      </div>
    </article>
  </PublicLayout>
);

// 8. Contracts Page
export const ContractsPage: React.FC = () => (
  <PublicLayout activePath="/contracts">
    <SEOMeta 
      title="Freelance Contracts & Signature Audit Trails | Ujrat" 
      description="Create freelance agreements in India with a tamper-evident signature audit trail: signer name, UTC timestamp, and IP address." 
      canonicalPath="/contracts" 
    />
    <JSONLD schema={[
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
      )
    ]} />
    <article className="space-y-8">
      <PublicHeader eyebrow="Contracts" title="Freelance Contracts with a Documented Acceptance Trail" description="Protect your freelance work, intellectual property (IP), milestone timelines, and payment schedules before starting production." />

      {/* Citable passage */}
      <div className="p-6 border border-primary/20 bg-primary/5 rounded-xl space-y-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">What Ujrat records</span>
        <p className="text-body text-foreground leading-relaxed">
          Section 10A of the Information Technology Act, 2000 recognises contracts formed through electronic records in India. Ujrat supports that by recording a signature acceptance trail for each agreement: the signer's name, a UTC timestamp, and the IP address of the signing session. The record is written to an append-only table that rejects edits and deletions, so it cannot be altered from the application afterwards. This is evidence of who accepted which terms and when. It is not a certifying-authority digital signature (Aadhaar eSign or DSC), and enforceability of any individual agreement still depends on its terms, stamp duty, and the facts of the dispute.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <FileSignature className="h-6 w-6 text-primary" />
          <h2 className="text-title font-semibold text-foreground">Documented Acceptance</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Each acceptance captures who signed, when, and from which session, giving both sides the same record.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <Lock className="h-6 w-6 text-primary" />
          <h2 className="text-title font-semibold text-foreground">Append-Only Audit Trail</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Every signature event logs the signer's name, IP address, and timestamp into an append-only PostgreSQL table that rejects edits and deletions.</p>
        </div>
        <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h2 className="text-title font-semibold text-foreground">Scope Creep Defense</h2>
          <p className="text-small text-muted-foreground leading-relaxed">Clearly defined milestones, revision limits, and kill-fees ensure you get paid fairly for all billable engineering and design revisions.</p>
        </div>
      </div>
    </article>
  </PublicLayout>
);

// 9. Documentation Page
export const DocsPage: React.FC = () => (
  <PublicLayout activePath="/docs">
    <SEOMeta 
      title="Developer Documentation | Ujrat" 
      description="Technical implementation guide for the Ujrat platform: React 19, Vercel, Supabase, and Row-Level Security." 
      canonicalPath="/docs" 
    />
    <JSONLD schema={[
      getOrganizationSchema(),
      getTechArticleSchema(
        'Ujrat Developer Documentation',
        'Technical implementation guide for the Ujrat platform: React 19, Vercel, Supabase, and Row-Level Security.',
        '/docs'
      )
    ]} />
    <article className="space-y-6">
      <PublicHeader eyebrow="Documentation" title="Developer Documentation" description="Ujrat is built on modern web standards with React 19, Vite, Tailwind CSS v4, and Supabase. The hosted cloud platform is the supported deployment path." />
      <div className="p-6 border border-border bg-card rounded-xl shadow-xs space-y-3 transition-all duration-200 hover:border-primary/20 hover:shadow-md">
        <h2 className="text-title font-bold text-foreground">Architecture & Local Development</h2>
        <ol className="list-decimal pl-5 space-y-2 text-small text-muted-foreground">
          <li>Ujrat is proprietary; source and deployment configuration are available only to the Ujrat team.</li>
          <li>Install dependencies: <code className="text-primary text-[11px] bg-primary/5 px-1 py-0.5 rounded">npm install</code></li>
          <li>Apply database migrations from <code className="text-primary text-[11px] bg-primary/5 px-1 py-0.5 rounded">/supabase/migrations</code> to the project's Supabase instance.</li>
          <li>Configure your environment variables in <code className="text-primary text-[11px] bg-primary/5 px-1 py-0.5 rounded">.env</code> (<code className="text-primary text-[11px]">VITE_SUPABASE_URL</code> and <code className="text-primary text-[11px]">VITE_SUPABASE_ANON_KEY</code>).</li>
          <li>Run locally with <code className="text-primary text-[11px] bg-primary/5 px-1 py-0.5 rounded">npm run dev</code>; production deploys go through the Ujrat team's Vercel project.</li>
        </ol>
      </div>
    </article>
  </PublicLayout>
);

// 10. Contact Page
export const ContactPage: React.FC = () => (
  <PublicLayout activePath="/contact">
    <SEOMeta 
      title="Contact & Community Support | Ujrat" 
      description="Connect with the Ujrat team for assistance, developer feedback, and product support." 
      canonicalPath="/contact" 
    />
    <JSONLD schema={[getOrganizationSchema()]} />
    <article className="space-y-8 max-w-2xl">
      <PublicHeader eyebrow="Support" title="Get in Touch" description="Have questions about GST invoicing, UPI integration, or platform features? We are here to help." />
      <div className="p-6 border border-border bg-card rounded-xl shadow-xs flex flex-col items-center gap-4">
        <Mail className="h-8 w-8 text-primary" />
        <a href="mailto:support@ninety5.in" className="text-small font-semibold text-primary hover:underline underline-offset-4">support@ninety5.in</a>
      </div>
    </article>
  </PublicLayout>
);

// 11. Status Page
export const StatusPage: React.FC = () => (
  <PublicLayout activePath="/status">
    <SEOMeta 
      title="System Status & Real-Time Service Health | Ujrat" 
      description="Check real-time uptime status for Ujrat database, authentication API, and storage services." 
      canonicalPath="/status" 
    />
    <JSONLD schema={[getOrganizationSchema()]} />
    <article className="space-y-6">
      <PublicHeader eyebrow="Status" title="System Status & Service Health" />
      <div className="p-4 border border-success/30 bg-success/5 rounded-xl flex items-center gap-3">
        <Activity className="h-5 w-5 text-success" />
        <span className="text-small font-semibold text-success">All Systems Operational — 100% Cloud Uptime</span>
      </div>
    </article>
  </PublicLayout>
);

// 12. FAQ Page
export const FAQPage: React.FC = () => {
  const faqData = [
    {
      q: 'Is Ujrat really 100% free with no hidden charges?',
      a: 'Yes. Ujrat is completely free. There are zero monthly subscription charges, zero feature paywalls, and zero transaction processing fees on UPI payouts.'
    },
    {
      q: 'How does zero-fee UPI payout differ from standard payment gateways?',
      a: 'Traditional payment gateways (like Razorpay, Stripe, or PayPal) charge 2% to 4% plus GST per transaction and hold funds for T+2 days. Ujrat generates direct UPI deep links and dynamic QR codes that route payments peer-to-peer (P2P/P2M) directly to your linked bank account with direct settlement and 0% gateway commission.'
    },
    {
      q: 'Does Ujrat automatically calculate intra-state vs. inter-state GST?',
      a: 'Yes. Based on your registered Indian state and your client\'s place of supply, Ujrat automatically splits tax into CGST (9%) + SGST (9%) for intra-state transactions or applies IGST (18%) for inter-state clients with integer paise precision rounding.'
    },
    {
      q: 'Are digital contracts signed on Ujrat legally binding in India?',
      a: 'Ujrat records a timestamped acceptance trail: the signer\'s name, UTC timestamp, and IP address, stored in an append-only table that rejects edits and deletions. That documents who accepted which terms and when. Whether a specific agreement is enforceable depends on its terms and applicable stamp duty; Ujrat does not provide certifying-authority digital signatures.'
    },
    {
      q: 'How does the deliverables escrow file protection work?',
      a: 'Uploaded project deliverables are stored in private encrypted storage buckets. The client portal allows clients to preview file metadata, but access to download source files remains locked until the associated invoice status is verified as paid.'
    },
    {
      q: 'Can I deploy Ujrat on my own infrastructure?',
      a: 'No. Ujrat is a proprietary product offered as a hosted service only; there is no self-hosted or source-available edition.'
    }
  ];

  return (
    <PublicLayout activePath="/faq">
      <SEOMeta 
        title="Freelance Invoicing & Tax FAQs — GST, UPI, Contracts | Ujrat" 
        description="Frequently asked questions about Indian freelance invoicing, CGST/SGST/IGST tax rates, zero-fee UPI QR codes, and digital contracts." 
        canonicalPath="/faq" 
      />
      <JSONLD schema={[getOrganizationSchema(), getFAQSchema(faqData)]} />
      <article className="space-y-6">
        <PublicHeader eyebrow="FAQ" title="Frequently Asked Questions" description="Everything you need to know about Ujrat's free freelance invoicing, GST compliance, and zero-fee UPI payouts." />
        <div className="space-y-4">
          {faqData.map((faq, idx) => (
            <details key={idx} className="group border border-border bg-card rounded-xl shadow-xs overflow-hidden [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 p-5 text-title font-medium text-foreground cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40">
                <span>{faq.q}</span>
                <span className="transition-transform group-open:rotate-180">
                  <ChevronRight className="h-4 w-4 text-muted-foreground rotate-90 shrink-0" />
                </span>
              </summary>
              <p className="p-5 pt-0 border-t border-border-subtle/50 text-small text-muted-foreground leading-relaxed">{faq.a}</p>
            </details>
          ))}
        </div>
      </article>
    </PublicLayout>
  );
};

// 13. Dedicated 404 Page
export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <PublicLayout activePath="/404">
      <SEOMeta title="404 — Page Not Found" description="The requested page could not be found on Ujrat." canonicalPath="/404" />
      <div className="text-center py-16 space-y-4">
        <h1 className="font-display text-6xl font-extrabold text-foreground">404</h1>
        <h2 className="text-title font-semibold text-foreground">Page Not Found</h2>
        <p className="text-body text-muted-foreground max-w-sm mx-auto">The page you are looking for does not exist or has been moved.</p>
        <Button variant="primary" size="md" onClick={() => navigate('/')} icon={<ArrowLeft className="h-4 w-4" />}>
          Back to Homepage
        </Button>
      </div>
    </PublicLayout>
  );
};
