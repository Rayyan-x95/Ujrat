import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  FileSignature,
  FileText,
  HelpCircle,
  Home,
  Layers,
  LockKeyhole,
  MoreVertical,
  PanelLeft,
  Play,
  QrCode,
  Redo2,
  Search,
  ShieldCheck,
  BadgeCheck,
  Undo2,
  Users,
  WalletCards,
  Workflow,
  X,
  Zap,
} from 'lucide-react';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { useHeroScrollParallax } from './MotionPrimitives';

interface HeroShowcaseProps {
  hasSession: boolean;
  onPrimaryCta: () => void;
}

const SIDEBAR_ITEMS = [
  { id: 0, label: 'Overview', icon: Home },
  { id: 1, label: 'Invoices', icon: Workflow, badge: '3' },
  { id: 2, label: 'UPI Ledger', icon: QrCode },
  { id: 0, label: 'Clients', icon: Users, altKey: 'clients' },
] as const;

const MEADOW_CAPABILITIES = [
  { label: 'Client Portal', icon: LockKeyhole },
  { label: 'CGST + SGST', icon: FileText },
  { label: 'IGST Ready', icon: Layers },
  { label: 'Direct UPI QR', icon: QrCode },
  { label: 'E-Contracts', icon: FileSignature },
  { label: 'GSTR-1 CSV', icon: ShieldCheck },
  { label: 'Zero Commission', icon: WalletCards },
] as const;

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  hasSession,
  onPrimaryCta,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const userInteractedRef = useRef(false);
  const [stage, setStage] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gstSupply, setGstSupply] = useState<'intra' | 'inter'>('intra');

  useHeroScrollParallax(heroRef);

  const selectStage = (next: number) => {
    userInteractedRef.current = true;
    setIsPlaying(false);
    setStage(next);
  };

  useEffect(() => {
    if (!isPlaying) return;
    const timers: number[] = [];
    setStage(0);
    timers.push(window.setTimeout(() => setStage(1), 1600));
    timers.push(window.setTimeout(() => setStage(2), 3200));
    timers.push(window.setTimeout(() => setIsPlaying(false), 4600));
    return () => timers.forEach(clearTimeout);
  }, [isPlaying]);

  // Run the workflow preview once after the hero entrance, unless the visitor
  // prefers reduced motion or has already taken control of the demo.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => {
      if (!userInteractedRef.current) setIsPlaying(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, []);

  const handleExploreClick = () => {
    if (hasSession) {
      onPrimaryCta();
      return;
    }
    const el = document.getElementById('use-cases');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onPrimaryCta();
    }
  };

  return (
    <section
      ref={heroRef}
      className="landing-hero-cobalt landing-home-hero flex min-h-screen min-h-[100dvh] flex-col pt-[64px] sm:pt-[66px]"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8">
        <div className="flex-1 min-h-2 sm:min-h-3" aria-hidden="true" />

        {/* Centered Editorial Hero Copy */}
        <div className="hero-parallax-copy flex flex-col items-center text-center">
          <h1 className="hero-enter hero-enter-2 font-editorial max-w-[780px] text-[32px] sm:text-[44px] lg:text-[48px] min-[1400px]:text-[54px] leading-[1.02] tracking-[-0.035em] text-white">
            Free GST Invoicing &amp; Zero-Fee UPI Payments for Indian Freelancers
          </h1>

          <p className="hero-enter hero-enter-3 mt-2 max-w-[600px] text-[13px] sm:text-[13.5px] leading-[1.45] text-white/84">
            Stop losing ~2.4% to payment gateways — proposals, GST invoices, approvals, and direct zero-fee UPI in one workspace.
          </p>

          <div className="hero-enter hero-enter-4 mt-3 sm:mt-3.5 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={handleExploreClick}
              className="inline-flex h-10 items-center justify-center rounded-[3px] bg-[#0B0E14] px-5 text-[12.5px] font-medium text-white shadow-sm transition-colors hover:bg-[#19202D] cursor-pointer"
            >
              {hasSession ? 'Open Workspace' : 'Explore Use Cases'}
            </button>

            <button
              type="button"
              onClick={() => {
                userInteractedRef.current = true;
                setIsPlaying(true);
              }}
              disabled={isPlaying}
              className="inline-flex h-10 items-center justify-center gap-2 bg-transparent px-2 text-[12.5px] font-medium text-white/85 underline-offset-8 transition-colors hover:text-white hover:underline cursor-pointer disabled:opacity-70"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>{isPlaying ? 'Playing product tour…' : 'Take a product tour'}</span>
            </button>
          </div>
        </div>

        <div className="flex-[0.55] min-h-3 sm:min-h-4" aria-hidden="true" />

        {/* Desktop SaaS Application Window nestled into the Meadow Horizon */}
        <div className="hero-enter hero-enter-3 hero-parallax-window relative z-10 mx-auto w-full max-w-[920px]">
          <div className="overflow-hidden rounded-t-[8px] border border-white/45 bg-white text-[#111827] shadow-[0_32px_80px_-16px_rgba(3,14,62,0.62)]">
            <div className="flex min-h-[240px]">
              {/* Left App Sidebar */}
              <aside className="hidden sm:flex w-[190px] shrink-0 flex-col border-r border-[#EAECEF] bg-white">
                <div className="flex h-9 items-center justify-between border-b border-[#F1F3F5] px-3.5">
                  <UjratLogo size={16} showText />
                  <PanelLeft className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                </div>

                <div className="mx-3 mt-2 mb-1.5 flex h-6.5 items-center justify-between rounded-[4px] border border-[#E5E7EB] bg-[#FAFAFB] px-2 text-[10.5px] text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-1.5">
                    <Search className="h-3 w-3" aria-hidden="true" />
                    Search...
                  </span>
                  <span className="font-mono text-[9.5px] text-[#9CA3AF]">⌘ F</span>
                </div>

                <p className="m-0 px-3.5 pt-2.5 pb-1 text-[11px] font-semibold text-[#9CA3AF]">
                  Overview
                </p>

                <nav aria-label="Workspace preview navigation" className="px-2 space-y-0.5">
                  {SIDEBAR_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = !('altKey' in item) && stage === item.id;
                    return (
                      <button
                        key={'altKey' in item ? item.altKey : item.label}
                        type="button"
                        onClick={() => selectStage(item.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-[11.5px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F3F4F6] font-semibold text-[#111827]'
                            : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {'badge' in item && item.badge && (
                          <span className="rounded-[3px] bg-[#E5E7EB]/80 px-1.5 py-0.2 font-mono text-[9.5px] font-medium text-[#374151]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Main Workspace Panel */}
              <div className="flex flex-1 min-w-0 flex-col bg-white">
                {/* Top App Bar */}
                <div className="flex h-9 items-center justify-between gap-2 border-b border-[#EAECEF] px-3 sm:px-4">
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[#6B7280]">
                    <span className="hidden sm:inline">Projects</span>
                    <span className="hidden sm:inline" aria-hidden="true">/</span>
                    <span className="truncate">Kaya Studio</span>
                    <span aria-hidden="true">/</span>
                    <span className="font-semibold text-[#111827] whitespace-nowrap">Workflows</span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <span className="hidden sm:inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280]">
                      <Bell className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span className="hidden sm:inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#E5E7EB] text-[#6B7280]">
                      <HelpCircle className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-medium text-[#374151]">
                      <span>GST Ready</span>
                      <BadgeCheck className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                    </span>
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[9.5px] font-semibold text-white">
                      MR
                    </span>
                  </div>
                </div>

                {/* Secondary Action Toolbar */}
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F3F5] bg-white px-3 sm:px-4 py-1">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <ArrowLeft className="h-3.5 w-3.5 text-[#6B7280] shrink-0" aria-hidden="true" />
                    <span className="truncate text-[11.5px] sm:text-[12px] font-semibold text-[#111827]">
                      Web Design &amp; Retainer
                    </span>
                    <span className="rounded-[3px] bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#4B5563]">
                      {stage === 2 ? 'PAID' : 'DRAFT'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden lg:inline-flex items-center gap-1 text-[10.5px] font-medium text-[#15803D]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Saved just now
                    </span>
                    <div className="hidden sm:flex -space-x-1.5">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#E0E7FF] text-[8.5px] font-semibold text-[#1E3A8A]">
                        KS
                      </span>
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#DCFCE7] text-[8.5px] font-semibold text-[#166534]">
                        MR
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectStage((stage + 1) % 3)}
                      className="hidden sm:inline-flex rounded-[4px] border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={onPrimaryCta}
                      className="rounded-[4px] bg-[#0B0E14] px-2.5 py-0.5 text-[10.5px] font-medium text-white hover:bg-[#1E2532] cursor-pointer"
                    >
                      Publish
                    </button>
                  </div>
                </div>

                {/* Dot-Grid Interactive Flow Canvas */}
                <div className="hero-canvas-grid relative flex-1 px-3 pt-2 pb-12 sm:px-5 sm:pb-13 min-[1400px]:pt-3 min-[1400px]:pb-16">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-white px-1.5 py-0.5 text-[#6B7280] shadow-2xs">
                      <Undo2 className="h-3 w-3" aria-hidden="true" />
                      <span className="h-3 w-px bg-[#E5E7EB]" aria-hidden="true" />
                      <Redo2 className="h-3 w-3" aria-hidden="true" />
                    </div>

                    <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#E5E7EB] bg-white px-2 py-0.5 font-mono text-[10px] text-[#4B5563] shadow-2xs">
                      <span>−</span>
                      <span>80%</span>
                      <span>+</span>
                    </div>
                  </div>

                  {/* Connected Workflow Nodes + Right Inspector */}
                  <div className="relative mt-2 flex flex-col md:flex-row md:items-start md:justify-between gap-2.5 md:gap-4">
                    <div className="relative flex-1 min-w-0 max-w-[430px]">
                      {/* Node 1 */}
                      <button
                        type="button"
                        onClick={() => selectStage(0)}
                        className={`relative w-full max-w-[220px] rounded-[6px] border bg-white p-1.5 sm:p-2 text-left shadow-[0_2px_8px_rgba(15,23,42,0.05)] transition-all cursor-pointer ${
                          stage === 0
                            ? 'border-primary ring-2 ring-primary/15'
                            : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#EEF2FF] text-primary">
                              <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                            Trigger · Scope Signed
                          </span>
                          <MoreVertical className="h-3 w-3 text-[#9CA3AF]" aria-hidden="true" />
                        </div>
                        <p className="m-0 mt-0.5 text-[10.5px] text-[#6B7280]">
                          Client accepted ₹35,000 proposal
                        </p>
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white bg-primary"
                        />
                      </button>

                      {/* Curved Connector SVG */}
                      <svg
                        viewBox="0 0 120 18"
                        className="ml-20 sm:ml-24 h-3.5 sm:h-4 w-28 text-[#CBD5E1]"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M4 0 C4 10, 92 8, 92 18"
                          stroke={stage >= 1 ? '#154ECC' : 'currentColor'}
                          strokeWidth="1.5"
                          strokeDasharray={stage >= 1 ? undefined : '3 3'}
                        />
                      </svg>

                      {/* Node 2 */}
                      <button
                        type="button"
                        onClick={() => selectStage(1)}
                        className={`relative ml-8 sm:ml-24 w-full max-w-[240px] rounded-[6px] border bg-white p-1.5 sm:p-2 text-left shadow-[0_6px_18px_rgba(20,64,214,0.1)] transition-all cursor-pointer ${
                          stage === 1
                            ? 'border-primary ring-2 ring-primary/15'
                            : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                              <FileText className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                            Issue GST Invoice · ₹41,300
                          </span>
                          <MoreVertical className="h-3 w-3 text-[#9CA3AF]" aria-hidden="true" />
                        </div>
                        <p className="m-0 mt-0.5 text-[10.5px] text-[#6B7280]">
                          {gstSupply === 'intra'
                            ? 'CGST ₹3,150 + SGST ₹3,150 (SAC 998314)'
                            : 'IGST ₹6,300 (18% · Inter-state)'}
                        </p>
                      </button>

                      {/* Node 3 (tucking into the rolling meadow crest) */}
                      <button
                        type="button"
                        onClick={() => selectStage(2)}
                        className={`ml-4 sm:ml-14 mt-2 w-full max-w-[215px] rounded-[6px] border bg-white p-1.5 sm:p-2 text-left shadow-xs transition-all cursor-pointer ${
                          stage === 2
                            ? 'border-[#15803D] ring-2 ring-[#15803D]/15'
                            : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                              <QrCode className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                            Direct UPI · ₹0 Fee
                          </span>
                        </div>
                        <p className="m-0 mt-0.5 text-[10px] text-[#6B7280]">
                          UTR reference verified in Ujrat
                        </p>
                      </button>
                    </div>

                    {/* Floating Right Inspector Panel */}
                    <div className="w-full md:w-[238px] shrink-0 rounded-[6px] border border-[#E5E7EB] bg-white p-2 sm:p-2.5 text-left shadow-[0_8px_24px_rgba(15,23,42,0.07)]">
                      <div className="flex items-center justify-between border-b border-[#F1F3F5] pb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F59E0B] text-white">
                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                          {stage === 0 && 'Agreement'}
                          {stage === 1 && 'Validate GST'}
                          {stage === 2 && 'UPI Settlement'}
                        </span>
                        <X className="h-3 w-3 text-[#9CA3AF]" aria-hidden="true" />
                      </div>

                      <div key={stage} className="animate-slide-up">
                        {stage === 0 && (
                          <div className="mt-1.5 space-y-1.5 text-[10.5px]">
                            <p className="m-0 text-[#4B5563]">
                              Client accepted scope and fee schedule via private portal link.
                            </p>
                            <div className="rounded-[4px] bg-[#F8FAFC] px-2.5 py-1.5 tabular-amount text-[11px] font-semibold text-[#111827]">
                              ACCEPTED · ₹35,000 + GST
                            </div>
                          </div>
                        )}

                        {stage === 1 && (
                          <div className="mt-1.5 space-y-1.5 text-[10.5px]">
                            <div className="flex rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] p-0.5 text-[10px]">
                              <button
                                type="button"
                                onClick={() => setGstSupply('intra')}
                                className={`flex-1 rounded-[3px] py-0.5 sm:py-1 font-medium cursor-pointer transition-colors ${
                                  gstSupply === 'intra'
                                    ? 'bg-[#0B0E14] text-white'
                                    : 'text-[#6B7280] hover:text-[#111827]'
                                }`}
                              >
                                CGST+SGST
                              </button>
                              <button
                                type="button"
                                onClick={() => setGstSupply('inter')}
                                className={`flex-1 rounded-[3px] py-0.5 sm:py-1 font-medium cursor-pointer transition-colors ${
                                  gstSupply === 'inter'
                                    ? 'bg-[#0B0E14] text-white'
                                    : 'text-[#6B7280] hover:text-[#111827]'
                                }`}
                              >
                                IGST 18%
                              </button>
                            </div>
                            <div
                              key={gstSupply}
                              className="animate-fade-in space-y-0.5 sm:space-y-1 rounded-[4px] border border-[#F1F3F5] bg-[#F8FAFC] px-2.5 py-1 sm:py-1.5 tabular-amount text-[11px] text-[#111827]"
                            >
                              <div className="hidden md:flex justify-between text-[#6B7280]">
                                <span>Subtotal</span>
                                <span className="font-medium text-[#111827]">₹35,000</span>
                              </div>
                              <div className="flex justify-between text-[#6B7280]">
                                <span>{gstSupply === 'intra' ? 'CGST + SGST' : 'IGST (18%)'}</span>
                                <span className="font-medium text-[#111827]">{gstSupply === 'intra' ? '₹3,150 × 2' : '₹6,300'}</span>
                              </div>
                              <div className="flex justify-between border-t border-[#E5E7EB] pt-0.5 sm:pt-1 font-bold text-primary">
                                <span>Total</span>
                                <span>₹41,300</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {stage === 2 && (
                          <div className="mt-1.5 space-y-1.5 text-[10.5px]">
                            <p className="m-0 text-[#4B5563]">
                              Dynamic UPI QR settled straight to your linked bank account.
                            </p>
                            <div className="rounded-[4px] bg-[#ECFDF5] px-2.5 py-1.5 tabular-amount text-[11px] font-semibold text-[#15803D]">
                              Paid ₹41,300 · ₹0 commission
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="hidden md:block mt-1.5 border-t border-[#F1F3F5] pt-1.5">
                        <p className="m-0 text-[9.5px] font-medium text-[#9CA3AF]">Next Step</p>
                        <p className="m-0 mt-0.5 text-[10.5px] font-medium text-[#374151]">
                          {stage === 0 && 'Generate GST invoice'}
                          {stage === 1 && 'Share portal & UPI QR'}
                          {stage === 2 && 'Release final deliverables'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rolling Sunlit Meadow Edge (real <img> layer) + Progressive Blur Scrim + Centered Capabilities Strip */}
      <div className="landing-meadow-horizon">
        <img
          src="/landing-meadow.webp"
          alt=""
          aria-hidden="true"
          width={1440}
          height={480}
          fetchPriority="high"
          decoding="async"
          className="meadow-top-fade hero-parallax-meadow pointer-events-none absolute inset-x-0 bottom-0 h-[265px] sm:h-[235px] lg:h-[245px] w-full object-cover sm:object-fill object-bottom select-none"
        />
        <div
          aria-hidden="true"
          className="progressive-blur-bottom pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-24 bg-gradient-to-t from-[#092105]/88 via-[#0F3608]/45 to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 sm:gap-x-9 sm:gap-y-2">
            {MEADOW_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-[12.5px] font-semibold tracking-[-0.01em] text-white/92 drop-shadow-xs"
                >
                  <Icon className="h-3.5 w-3.5 text-white/85" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroShowcase;
