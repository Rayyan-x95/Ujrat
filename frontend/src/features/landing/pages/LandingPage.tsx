import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import { JSONLD, getOrganizationSchema, getWebsiteSchema, getSoftwareApplicationSchema } from '@/shared/ui/JSONLD';
import { Button } from '@/shared/ui/Button';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { UniversalNavbar } from '@/shared/ui/UniversalNavbar';
import { 
  Users, 
  FolderKanban, 
  FileText, 
  FileSignature, 
  QrCode, 
  HardDrive, 
  Bell, 
  ChevronRight, 
  ArrowRight, 
  Check, 
  DollarSign,
  Workflow,
  Lock,
  ShieldCheck,
  Activity
} from 'lucide-react';

// ─── Static module-level data — never recreated on render ───────────────────────
// Note: workflowSteps/features still use JSX icons so they stay inside the component.
// faqs and schemaList are pure data and are hoisted here.
const FAQS = [
  {
    q: 'Is Ujrat completely free to use?',
    a: 'Yes, Ujrat is completely free. There are no pricing tiers, no monthly subscriptions, no payment processing commissions, and no user limits. You get access to all features—including client CRM, proposal templates, contract signatures, GST invoicing, UPI QR codes, and file hosting—completely free.'
  },
  {
    q: 'How does Ujrat charge zero fees for payments?',
    a: "Ujrat integrates directly with the Unified Payments Interface (UPI) network of India. By generating dynamic UPI intent strings and QR codes, payments are sent directly from your client's banking app to your linked UPI VPA. Because UPI transaction processing is direct peer-to-peer (P2P/P2M), there are no third-party gateways or commissions involved, resulting in a 0% processing fee."
  },
  {
    q: 'Does it calculate Indian GST automatically?',
    a: "Yes. Ujrat features an automated Indian taxation logic. When generating an invoice, it checks the place of supply (your client's state) against your registered state. It then dynamically calculates and applies CGST + SGST (intra-state) or IGST (inter-state) accordingly. You can also specify custom HSN or SAC codes for each deliverable item."
  },
  {
    q: 'Is the digital contract e-signature legally binding?',
    a: "Ujrat records a tamper-evident acceptance trail for every contract: the signer's email, UTC timestamp, IP address, and browser user agent, written to an append-only table. That is evidence of who accepted what, and when. Whether a given agreement is enforceable depends on its terms and applicable stamp duty — Ujrat does not provide certifying-authority (Aadhaar eSign / DSC) signatures."
  },
  {
    q: 'How does the secure file delivery escrow work?',
    a: 'When you upload files for a project, Ujrat stores them securely in a private Supabase Storage bucket. The client can view the files\' metadata (name, size, type) on their portal, but download links are restricted. Once the invoice status changes to "Paid" (either manually marked by you or verified via payment transaction), the system enables access, allowing the client to download the final deliverables.'
  },
  {
    q: 'Can I deploy Ujrat on my own infrastructure?',
    a: 'Yes! You can deploy your own private instance using the included database schemas and migration SQL files on your own Vercel account and Supabase project. The hosted Ujrat platform is the supported offering.'
  },
  {
    q: 'How is my database security and privacy handled?',
    a: 'Ujrat is designed with a security-first architecture. It utilizes Supabase Row-Level Security (RLS) policies at the database layer. This ensures that every SQL query is scoped to the authenticated user ID, making it impossible for any user to read, edit, or delete data belonging to another workspace.'
  }
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeStep, setActiveStep] = useState<number>(0);
  const [emailInput, setEmailInput] = useState('');

  const handleCTAClick = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/signup');
    }
  };

  const handleHeroSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      navigate(`/signup?email=${encodeURIComponent(emailInput.trim())}`);
    } else {
      navigate('/signup');
    }
  };

  // Interactive Solution Pipeline Workflow Steps
  const workflowSteps = [
    {
      title: 'Client Connect',
      icon: <Users className="h-4 w-4" />,
      description: 'Centralize contact details, billing history, active milestones, and workspace notes in one profile.',
      detail: 'Eliminate WhatsApp chat tracking. Maintain a single source of truth for every client relationship. View aggregate lifetime value (LTV) and on-time payment speed metrics for each client profile instantly.'
    },
    {
      title: 'Project Setup',
      icon: <FolderKanban className="h-4 w-4" />,
      description: 'Define the deliverables, milestones, timeline, and budget parameters.',
      detail: 'Keep production tasks organized. Toggle between grid and list views as the project progresses. Easily manage client scopes, timelines, revisions, and deliverables in one unified dashboard.'
    },
    {
      title: 'Proposal & Pricing',
      icon: <FileText className="h-4 w-4" />,
      description: 'Generate web-based proposals with itemized scopes, terms, and digital approval.',
      detail: 'No more PDF exporting. Clients approve online in one click, creating a seamless audit trail. Set clear milestone pricing structures, advance payments, and revision policies that clients sign off on before you write a single line of code.'
    },
    {
      title: 'Digital Contract',
      icon: <FileSignature className="h-4 w-4" />,
      description: 'Bind scopes to legal clauses. Collect a timestamped acceptance before starting work.',
      detail: 'Comes with default contract templates customized for freelance engagements, IP protection, and payment timelines. Each acceptance records the signer, UTC timestamp, IP, and browser metadata so the agreement terms and who agreed to them are documented.'
    },
    {
      title: 'GST Invoicing',
      icon: <FileText className="h-4 w-4" />,
      description: 'Create professional GST-compliant invoices with CGST, SGST, IGST, and HSN codes.',
      detail: 'Automatic tax calculations with integrated Indian state rules (e.g. IGST vs SGST/CGST). Dynamically applies discount tables and creates invoice items directly linked to approved project deliverables.'
    },
    {
      title: 'UPI Payment',
      icon: <QrCode className="h-4 w-4" />,
      description: 'Generate dynamic UPI QR codes and deep links. Get paid directly to your bank account.',
      detail: 'Zero transaction fees. Direct UPI routing supports Google Pay, PhonePe, Paytm, BHIM, and any Indian bank application. Pre-fills exact invoicing details to prevent client input mistakes and settlement delays.'
    },
    {
      title: 'Deliverables Delivery',
      icon: <HardDrive className="h-4 w-4" />,
      description: 'Upload files to a secure storage bucket. Release only when invoices are marked as paid.',
      detail: 'Protects your intellectual property. Client portal locks files and restricts downloads until the final payment clears. Direct integration with Supabase Storage guarantees private, lightning-fast file distribution.'
    }
  ];

  // Features list for Bento Grid
  const features = [
    {
      title: 'Client CRM',
      description: 'Maintain clean, dedicated records of all client details, notes, and overall payment histories.',
      icon: <Users className="h-5 w-5 text-primary" />,
      tag: 'Relationships'
    },
    {
      title: 'Project Lifecycles',
      description: 'Track production timelines, milestones, and deliverables from proposal to wrap up.',
      icon: <FolderKanban className="h-5 w-5 text-primary" />,
      tag: 'Kanban'
    },
    {
      title: 'Dynamic Proposals',
      description: 'Create elegant web-based proposals. Let clients approve and comment in real time.',
      icon: <FileText className="h-5 w-5 text-primary" />,
      tag: 'Conversion'
    },
    {
      title: 'E-Sign Contracts',
      description: 'Verify agreements instantly with tamper-evident digital signatures and audit history.',
      icon: <FileSignature className="h-5 w-5 text-primary" />,
      tag: 'Legalities'
    },
    {
      title: 'Indian GST Engine',
      description: 'Auto-calculate CGST, SGST, and IGST rates. Handles state routing and HSN codes automatically.',
      icon: <DollarSign className="h-5 w-5 text-primary" />,
      tag: 'Taxation'
    },
    {
      title: 'UPI Instant Payouts',
      description: 'Generate dynamic QR codes with exact payment amounts to eliminate errors. No middleman fees.',
      icon: <QrCode className="h-5 w-5 text-primary" />,
      tag: 'Payments'
    },
    {
      title: 'Client Portals',
      description: 'A beautiful shared dashboard for clients to review scopes, sign documents, and download files.',
      icon: <Workflow className="h-5 w-5 text-primary" />,
      tag: 'Experience'
    },
    {
      title: 'Secure File Escrow',
      description: 'Store deliverables securely. Automatic download restrictions until the invoice is paid.',
      icon: <Lock className="h-5 w-5 text-primary" />,
      tag: 'Security'
    },
    {
      title: 'Real-time Alerts',
      description: 'Automated email alerts keep clients and freelancers informed of proposals, contracts, and payments.',
      icon: <Bell className="h-5 w-5 text-primary" />,
      tag: 'Automation'
    }
  ];

  // Combine schemas for JSONLD injection
  const schemaList = [
    getWebsiteSchema(),
    getOrganizationSchema(),
    getSoftwareApplicationSchema(),
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'mainEntity': FAQS.map(faq => ({
        '@type': 'Question',
        'name': faq.q,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': faq.a
        }
      }))
    }
  ];

  // Use module-level FAQS constant
  const faqs = FAQS;

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/10 selection:text-primary">
      <SEOMeta 
        title="Ujrat — Free Freelance Invoicing, GST & Zero-Fee UPI Payments Platform" 
        description="The free workspace for Indian freelancers. Manage clients, create digital contracts, generate GST invoices, and get paid directly via zero-fee UPI QR codes."
        canonicalPath="/"
      />
      <JSONLD schema={schemaList} />

      {/* ─── Universal Navigation Header ────────────────────────────────────────── */}
      <UniversalNavbar activePath="/" />

      <main>

      {/* ─── Hero Section ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-surface/40">
        <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-16 px-6 pt-16 pb-20 md:pt-24 md:pb-28 lg:grid-cols-12">

          {/* Copy */}
          <div className="animate-slide-up min-w-0 lg:col-span-5">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              <span className="h-px w-8 bg-primary" aria-hidden="true" />
              For Indian freelancers
            </p>
            <h1 className="mt-5 font-display text-[2.6rem] font-bold leading-[1.02] tracking-tight text-foreground sm:text-6xl">
              Stop Losing 3% on Invoices.{' '}
              <span className="text-primary">Get Paid Directly via Zero-Fee UPI.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
              The all-in-one freelance operating system built for India. Manage clients, send digital contracts with a documented acceptance trail, automate GST invoicing, and keep 100% of your earnings with direct UPI payouts.
            </p>

            {user ? (
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/dashboard')}
                className="mt-9 font-semibold px-8 rounded-full"
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <form onSubmit={handleHeroSignUp} className="mt-9 flex w-full max-w-md flex-col gap-2 rounded-3xl border border-border bg-card p-2 shadow-sm min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-1.5 min-[480px]:rounded-full min-[480px]:p-1.5">
                  <input
                    type="email"
                    placeholder="Enter your professional email..."
                    aria-label="Email address"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="h-10 w-full min-w-0 bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 rounded-full min-[480px]:w-auto min-[480px]:flex-1"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="h-10 w-full shrink-0 whitespace-nowrap rounded-full px-5 text-[13px] font-semibold shadow-sm min-[480px]:w-auto"
                  >
                    Start Free Workspace
                  </Button>
                </form>
                <a
                  href="#use-cases"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Who is it for
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </>
            )}

            <div className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <p className="font-display text-xl font-bold text-foreground">₹0</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Gateway commission</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-foreground">18% GST</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Auto CGST · SGST · IGST</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-foreground">SAC 998314</p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Pre-configured codes</p>
              </div>
            </div>

            <a href="#onboarding" className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80">
              <Activity className="h-3.5 w-3.5" />
              How to get started in 3 mins
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Invoice artifact */}
          <div className="relative animate-scale-in pb-10 min-w-0 lg:col-span-7">
            <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-2xl border border-border bg-surface" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card text-left shadow-xl">
              <div className="flex items-start justify-between gap-6 border-b border-border-subtle px-6 py-5 sm:px-8">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Tax Invoice</p>
                  <p className="mt-1 font-display text-lg font-bold text-foreground">INV-048 · HyperTech India</p>
                </div>
                <span className="rounded-full border border-success/20 bg-success/10 px-2.5 py-0.5 text-[10px] font-bold text-success">Paid</span>
              </div>

              <div className="space-y-3 px-6 py-5 text-sm sm:px-8">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Website design sprint</span>
                  <span className="font-mono text-foreground">₹35,000</span>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-3">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono text-foreground">₹35,000</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">CGST · 9%</span>
                  <span className="font-mono text-muted-foreground">₹3,150</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">SGST · 9%</span>
                  <span className="font-mono text-muted-foreground">₹3,150</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border bg-surface/60 px-6 py-4 sm:px-8">
                <span className="flex items-center gap-2 text-sm font-semibold text-success">
                  <Check className="h-4 w-4" />
                  Paid via UPI
                </span>
                <span className="font-display text-xl font-bold text-foreground">₹41,300</span>
              </div>
            </div>

            <div className="absolute -bottom-0 left-6 hidden items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-lg sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-success/10 text-success">
                <Check className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">Payment received</span>
                <span className="block text-xs text-muted-foreground">₹41,300 · 0% fee via UPI</span>
              </span>
            </div>
          </div>

        </div>
      </section>


      {/* ─── Problem Section ─────────────────────────────────────────── */}
      <section className="py-20 border-t border-border-subtle">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">The Problem</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Freelancing is simple. Running a business is not.
            </p>
            <p className="mt-4 text-body text-muted-foreground max-w-lg">
              Most freelancers spend 30% of their working hours on administrative duties rather than shipping actual deliverables.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* The Old Way */}
            <div className="p-6 sm:p-7 border border-destructive/20 bg-destructive/5 dark:bg-destructive/10 rounded-xl space-y-4 shadow-xs">
              <h3 className="text-title font-semibold text-foreground flex items-center gap-2">
                <span className="text-destructive" aria-hidden="true">✕</span> The Fragmented Way
              </h3>
              <ul className="space-y-3.5 text-small text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <span className="text-destructive shrink-0 mt-0.5">•</span>
                  <span><strong>Scattered details:</strong> Keeping track of client specs in WhatsApp, contracts in drive folders, and payouts in GPay history.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-destructive shrink-0 mt-0.5">•</span>
                  <span><strong>Zero validation:</strong> Clients downloading source files and disappearing before final payment clearance.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-destructive shrink-0 mt-0.5">•</span>
                  <span><strong>Manual Invoicing:</strong> Copy-pasting Word templates for GST details, guessing IGST vs CGST rules.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-destructive shrink-0 mt-0.5">•</span>
                  <span><strong>High Fees:</strong> Giving away 2-4% of hard-earned revenue to traditional invoicing and billing gateways.</span>
                </li>
              </ul>
            </div>

            {/* The Ujrat Way */}
            <div className="p-6 sm:p-7 border border-primary/20 bg-primary/5 dark:bg-primary/10 rounded-xl space-y-4 shadow-xs">
              <h3 className="text-title font-semibold text-foreground flex items-center gap-2">
                <span className="text-primary" aria-hidden="true">✓</span> The Ujrat Workflow
              </h3>
              <ul className="space-y-3.5 text-small text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <span className="text-primary shrink-0 mt-0.5">•</span>
                  <span><strong>Unified pipeline:</strong> Proposals, contracts, invoicing, files, and payouts connected in a single sequential engine.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary shrink-0 mt-0.5">•</span>
                  <span><strong>Escrow delivery:</strong> Client files are automatically locked until payment receipts are verified on-chain or via UPI.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary shrink-0 mt-0.5">•</span>
                  <span><strong>Auto-Tax Calculations:</strong> Built-in Indian GST engine dynamically computes exact regional taxation.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-primary shrink-0 mt-0.5">•</span>
                  <span><strong>Zero Payout Fees:</strong> Direct UPI intent integration means instant transfers with absolutely 0% commission.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Solution Section (Interactive Workflow) ──────────────────── */}
      <section id="workflow" className="py-20 bg-surface/30 border-t border-border-subtle">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">The Solution</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              One seamless workflow engine
            </p>
            <p className="mt-4 text-body text-muted-foreground">
              Click on each step below to inspect how Ujrat streamlines that stage of your project lifecycle.
            </p>
          </div>

          {/* Interactive workflow panel */}
          <div className="mt-14 max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {/* Left selector */}
            <div className="lg:col-span-1 flex flex-wrap lg:flex-col gap-2 pb-4 lg:pb-0 border-b lg:border-b-0 border-border-subtle">
              {workflowSteps.map((step, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveStep(idx)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-small font-medium transition-all shrink-0 cursor-pointer ${
                    activeStep === idx 
                      ? 'bg-card text-foreground border border-border shadow-sm ring-1 ring-primary/5' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-surface'
                  }`}
                >
                  <div className={`p-1.5 rounded-md ${activeStep === idx ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>
                    {step.icon}
                  </div>
                  <span>{step.title}</span>
                </button>
              ))}
            </div>

            {/* Right details display */}
            <div className="lg:col-span-2 p-6 sm:p-8 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs animate-scale-in">
              {(() => {
                const currentStep = workflowSteps[activeStep];
                if (!currentStep) return null;
                return (
                  <div className="space-y-4">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Step 0{activeStep + 1}</span>
                    <h3 className="font-display text-2xl font-bold text-foreground">
                      {currentStep.title}
                    </h3>
                    <p className="text-body text-foreground">
                      {currentStep.description}
                    </p>
                    <p className="text-small text-muted-foreground leading-relaxed">
                      {currentStep.detail}
                    </p>
                  </div>
                );
              })()}

              {/* Step indicator visuals */}
              <div className="mt-8 border-t border-border-subtle pt-6 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {workflowSteps.map((_, idx) => (
                    <div 
                      key={idx} 
                      className={`h-1.5 rounded-full transition-all ${idx === activeStep ? 'w-6 bg-primary' : 'w-1.5 bg-border'}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    disabled={activeStep === 0}
                    onClick={() => setActiveStep(v => Math.max(0, v - 1))}
                  >
                    Previous
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    disabled={activeStep === workflowSteps.length - 1}
                    onClick={() => setActiveStep(v => Math.min(workflowSteps.length - 1, v + 1))}
                  >
                    Next Step
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Features Section (Bento Grid) ───────────────────────────── */}
      <section id="features" className="py-20 border-t border-border-subtle">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-16">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Comprehensive Capabilities</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Everything required to scale your business
            </p>
            <p className="mt-4 text-body text-muted-foreground">
              Ujrat brings structural integrity to freelancing. Designed for fast and fluid interactions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {features.map((feat, idx) => (
              <div 
                key={idx} 
                className="p-6 border border-border bg-card rounded-xl flex flex-col justify-between hover:border-primary/30 hover:shadow-md transition-all duration-200 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="p-2 bg-primary/5 border border-primary/10 rounded-md w-max">
                    {feat.icon}
                  </div>
                  <div>
                    <h3 className="text-title font-semibold text-foreground">{feat.title}</h3>
                    <p className="text-small text-muted-foreground mt-1.5 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-border-subtle/40 flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{feat.tag}</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Use Cases Section ────────────────────────────────────────── */}
      <section id="use-cases" className="py-20 border-t border-border-subtle bg-surface/20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-16">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Use Cases</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Tailored for modern independent professionals
            </p>
            <p className="mt-4 text-body text-muted-foreground">
              Whether you are coding software, designing interfaces, or consulting on strategy, Ujrat adapts to your specific billing and client relationship needs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Use Case 1 */}
            <div className="p-6 sm:p-7 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
              <div className="space-y-4">
                <div className="h-9 w-9 rounded-md bg-primary/5 border border-primary/10 flex items-center justify-center text-primary">
                  <Workflow className="h-5 w-5" />
                </div>
                <h3 className="text-title font-bold text-foreground">Developers & Designers</h3>
                <p className="text-small text-muted-foreground leading-relaxed">
                  Protect your intellectual property. Send digital milestone proposals, get e-signed IP assignments, and upload source files or Figma assets directly to the escrow delivery portal. Files are securely locked until payments are fully cleared.
                </p>
              </div>
            </div>

            {/* Use Case 2 */}
            <div className="p-6 sm:p-7 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
              <div className="space-y-4">
                <div className="h-9 w-9 rounded-md bg-primary/5 border border-primary/10 flex items-center justify-center text-primary">
                  <FileText className="h-5 w-5" />
                </div>
                <h3 className="text-title font-bold text-foreground">Copywriters & Creators</h3>
                <p className="text-small text-muted-foreground leading-relaxed">
                  Streamline the onboarding intake. Gather clean client requirements and reference files via dynamic brief forms. Link copy deliverables to specific invoice items and calculate regional Indian GST rates instantly.
                </p>
              </div>
            </div>

            {/* Use Case 3 */}
            <div className="p-6 sm:p-7 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
              <div className="space-y-4">
                <div className="h-9 w-9 rounded-md bg-primary/5 border border-primary/10 flex items-center justify-center text-primary">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="text-title font-bold text-foreground">Agencies & Consultants</h3>
                <p className="text-small text-muted-foreground leading-relaxed">
                  Establish permanent client portals for ongoing retainers. Present clean client CRM panels to track multiple project stages, generate zero-fee UPI QR codes for monthly billings, and log automated audit trails for compliance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── How It Works Section ────────────────────────────────────── */}
      <section className="py-20 bg-surface/30 border-t border-border-subtle">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-16">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Onboarding</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Launch in three simple steps
            </p>
            <p className="mt-4 text-body text-muted-foreground">
              Zero complicated configurations. Initialize your workspace and secure client contracts in minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto relative">
            {[
              { step: '01', title: 'Connect & Setup UPI', desc: 'Sign up, enter your payout credentials (UPI ID or bank account), and set up tax preferences.' },
              { step: '02', title: 'Draft Proposal & Scope', desc: 'Create a project, build a client profile, and draft an online proposal detailing milestones.' },
              { step: '03', title: 'Invite Client & Get Paid', desc: 'Share the portal link. Your client approves, signs the contract, pays via UPI QR, and unlocks files.' }
            ].map((item, i) => (
              <div key={i} className="relative flex flex-col justify-between p-6 sm:p-7 border border-border bg-card rounded-xl shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
                <div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-mono text-sm font-bold text-primary-foreground">{item.step}</span>
                  <h3 className="text-title font-semibold text-foreground mt-3">{item.title}</h3>
                  <p className="text-small text-muted-foreground mt-2 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Security & Isolation Section ───────────────────────────────── */}
      <section className="py-20 border-t border-border-subtle bg-background">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-16">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Security & Isolation</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Architected for complete data privacy
            </p>
            <p className="mt-4 text-body text-muted-foreground">
              Ujrat is designed as a secure workspace. Your clients, invoices, and payments are protected by database-level access control and private file storage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="p-6 sm:p-7 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
              <div>
                <div className="p-2 bg-primary/5 border border-primary/10 rounded-md w-max text-primary">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-title font-semibold text-foreground mt-4">Row-Level Security (RLS)</h3>
                <p className="text-small text-muted-foreground mt-2 leading-relaxed">
                  Every table in the Ujrat database is strictly isolated. Row-Level Security policies at the PostgreSQL layer ensure that users can only read or write records associated with their own verified profile ID.
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-7 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
              <div>
                <div className="p-2 bg-primary/5 border border-primary/10 rounded-md w-max text-primary">
                  <Lock className="h-5 w-5" />
                </div>
                <h3 className="text-title font-semibold text-foreground mt-4">Secure Deliverables Escrow</h3>
                <p className="text-small text-muted-foreground mt-2 leading-relaxed">
                  Uploaded files are kept in private Supabase Storage buckets. The server blocks download token generation dynamically until the billing status of the associated deliverable is marked as paid.
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-7 border border-border bg-card rounded-xl flex flex-col justify-between shadow-xs hover:border-primary/20 hover:shadow-md transition-all duration-200">
              <div>
                <div className="p-2 bg-primary/5 border border-primary/10 rounded-md w-max text-primary">
                  <FileSignature className="h-5 w-5" />
                </div>
                <h3 className="text-title font-semibold text-foreground mt-4">Tamper-Evident Audit Trails</h3>
                <p className="text-small text-muted-foreground mt-2 leading-relaxed">
                  Contract acceptances record the signer's email hash, UTC timestamp, IP address, and browser user agent into an append-only table, so there is a durable record of who agreed and when.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>



      {/* ─── Pricing Section ─────────────────────────────────────────── */}
      <section id="pricing" className="border-t border-border-subtle py-24 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-14 max-w-2xl">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">100% Free & No Commission</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              No subscription tiers. No commissions.
            </p>
            <p className="mt-4 text-body text-muted-foreground">
              Ujrat is built to empower freelancers. All features are fully unlocked for everyone, with zero payment gateway fees.
            </p>
          </div>

          <div className="grid max-w-5xl gap-6 lg:grid-cols-5">
            <div className="relative overflow-hidden rounded-2xl bg-foreground p-8 text-background shadow-xl md:p-10 lg:col-span-3">
              <span className="absolute right-6 top-6 rounded-full border border-background/25 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-background/80">
                Proprietary
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-background/60">Core Workspace</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-6xl font-extrabold">₹0</span>
                <span className="text-background/60">/ forever</span>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-background/70">
                Enjoy complete access to client CRM boards, digital proposal templates, e-signatures, GST calculations, dynamic UPI payments, and secure file hosting with absolutely no credit card required.
              </p>

              <ul className="mt-8 grid gap-3 border-t border-background/15 pt-8 text-sm sm:grid-cols-2">
                {['Unlimited Clients', 'Unlimited Projects', '0% Payment Commissions', 'GST invoicing — CGST · SGST · IGST', 'Digital contracts & proposals', 'Secure file delivery portal'].map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-success" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                variant="primary"
                size="lg"
                onClick={handleCTAClick}
                className="mt-10 w-full rounded-full px-8 font-semibold shadow-sm sm:w-auto"
              >
                Launch Workspace
              </Button>
            </div>

            <div className="rounded-2xl border border-border bg-card p-8 shadow-sm md:p-10 lg:col-span-2">
              <h3 className="font-display text-xl font-bold text-foreground">What 0% actually saves</h3>
              <div className="mt-6 space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Invoice value</span>
                  <span className="font-mono font-semibold text-foreground">₹1,00,000</span>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-4">
                  <span className="text-muted-foreground">Gateway at 2% + GST</span>
                  <span className="font-mono font-semibold text-destructive">≈ ₹2,360</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-semibold text-foreground">With Ujrat</span>
                  <span className="font-mono font-bold text-success">₹0</span>
                </div>
              </div>
              <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
                UPI pays directly from your client's app to your VPA — there is no gateway in between taking a cut.
              </p>
              <Link to="/upi" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80">
                How UPI invoicing works
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>


      {/* ─── FAQ Section (SEO Optimized Accordion) ───────────────────── */}
      <section id="faq" className="py-20 border-t border-border-subtle">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-14">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Frequently Asked Questions</h2>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Got questions? We have answers.
            </p>
          </div>

          <div className="max-w-3xl space-y-4">
            {faqs.map((faq, idx) => (
              <details 
                key={idx} 
                className="group border border-border rounded-xl bg-card shadow-xs overflow-hidden [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex items-center justify-between gap-4 p-5 text-title font-medium text-foreground cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40">
                  <span>{faq.q}</span>
                  <span className="transition-transform group-open:rotate-180">
                    <ChevronRight className="h-4 w-4 text-muted-foreground rotate-90" />
                  </span>
                </summary>
                <div className="p-5 pt-0 border-t border-border-subtle/50 text-small text-muted-foreground leading-relaxed">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Call To Action Section ──────────────────────────────────── */}
      <section className="bg-foreground py-24 text-background md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.05]">
              Elevate your freelance workflow today
            </h2>
            <p className="mt-5 text-base leading-relaxed text-background/70 sm:text-lg">
              Sign up for Ujrat and experience a completely seamless, secure, and professional client payment lifecycle.
            </p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Button
                variant="primary"
                size="lg"
                onClick={handleCTAClick}
                className="w-full rounded-full px-8 font-semibold sm:w-auto"
              >
                Get Started for Free
              </Button>
              <span className="text-sm text-background/60">Free forever · No card required</span>
            </div>
          </div>
        </div>
      </section>


      </main>

      {/* ─── Footer Section ──────────────────────────────────────────── */}
      <footer className="border-t border-border-subtle bg-card py-12 text-small text-muted-foreground">
        <div className="mx-auto max-w-7xl px-6 grid grid-cols-2 md:grid-cols-5 gap-8">
          
          {/* Logo Brand lockup */}
          <div className="col-span-2 space-y-4">
            <UjratLogo size={38} showText={true} />
            <p className="text-small text-muted-foreground leading-relaxed max-w-xs">
              Ujrat is the premium freelance workflow and GST invoicing portal for Indian freelancers. Designed for absolute simplicity.
            </p>
            <p className="text-[11px] text-muted-foreground">
              © {new Date().getFullYear()} Ujrat. All rights reserved.
            </p>
          </div>

          {/* Links cols */}
          <div>
            <h3 className="font-semibold text-foreground text-small uppercase tracking-wider mb-4">Product</h3>
            <ul className="space-y-2.5">
              <li><Link to="/features" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Features</Link></li>
              <li><Link to="/pricing" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Pricing</Link></li>
              <li><Link to="/gst" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">GST Engine</Link></li>
              <li><Link to="/upi" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">UPI Payouts</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-foreground text-small uppercase tracking-wider mb-4">Resources</h3>
            <ul className="space-y-2.5">
              <li><Link to="/docs" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Documentation</Link></li>
              <li><Link to="/faq" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">FAQs</Link></li>
              <li><Link to="/status" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Status</Link></li>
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

export default LandingPage;
