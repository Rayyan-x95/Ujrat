import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSignature,
  FileText,
  Home,
  Layers,
  LockKeyhole,
  LockOpen,
  PanelLeft,
  Play,
  QrCode,
  Redo2,
  RotateCcw,
  Search,
  ShieldCheck,
  Undo2,
  Users,
  WalletCards,
  Workflow,
  X,
  Zap,
} from 'lucide-react';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { useHeroScrollParallax } from './MotionPrimitives';
import {
  DEMO_GST_RATES,
  DEMO_SAC_PRESETS,
  DEMO_SCENARIOS,
  DEMO_TDS_OPTIONS,
  ZOOM_LEVELS,
  buildDemoGstr1Csv,
  buildDemoUpiUri,
  calculateDemoInvoice,
  createDemoStateFromScenario,
  formatINRCompact,
  getDemoScenario,
  isValidDemoUtr,
  isValidDemoVpa,
  type DemoStage,
  type DemoState,
  type DemoSupply,
  type DemoTdsKey,
  type DemoView,
} from './heroDemoData';

interface HeroShowcaseProps {
  hasSession: boolean;
  onPrimaryCta: () => void;
}

const INITIAL_SCENARIO = DEMO_SCENARIOS[0]!;
const INITIAL_DEMO_STATE = createDemoStateFromScenario(INITIAL_SCENARIO);

const SUPPLY_LABEL: Record<DemoSupply, string> = {
  intra: 'CGST + SGST',
  inter: 'IGST',
  export: 'Export LUT',
};

const SIDEBAR_ITEMS: { key: DemoView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
  { key: 0, label: 'Overview', icon: Home },
  { key: 1, label: 'Invoices', icon: Workflow, badge: '1' },
  { key: 2, label: 'UPI Ledger', icon: QrCode },
  { key: 'clients', label: 'Clients', icon: Users, badge: String(DEMO_SCENARIOS.length) },
];

const MEADOW_CAPABILITIES = [
  { label: 'Client Portal', icon: LockKeyhole, action: 'clients' },
  { label: 'CGST + SGST', icon: FileText, action: 'intra' },
  { label: 'IGST Ready', icon: Layers, action: 'inter' },
  { label: 'Direct UPI QR', icon: QrCode, action: 'upi' },
  { label: 'E-Contracts', icon: FileSignature, action: 'agreement' },
  { label: 'GSTR-1 CSV', icon: ShieldCheck, action: 'csv' },
  { label: 'Zero Commission', icon: WalletCards, action: 'upi' },
] as const;

const PROGRESS_STEPS = [
  { step: 0, label: 'Scope', shortLabel: 'Scope', targetProgress: 0.06 },
  { step: 1, label: 'GST Invoice', shortLabel: 'GST', targetProgress: 0.42 },
  { step: 2, label: 'Direct UPI', shortLabel: 'UPI', targetProgress: 0.70 },
  { step: 3, label: 'Paid', shortLabel: 'Paid', targetProgress: 0.94 },
] as const;

function getScrollStep(progress: number): 0 | 1 | 2 | 3 {
  if (progress < 0.28) return 0;
  if (progress < 0.58) return 1;
  if (progress < 0.82) return 2;
  return 3;
}

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  hasSession,
  onPrimaryCta,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const userInteractedRef = useRef(false);
  const lastScrollStepRef = useRef<number | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<DemoView>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [demo, setDemo] = useState<DemoState>(INITIAL_DEMO_STATE);
  const [past, setPast] = useState<DemoState[]>([]);
  const [future, setFuture] = useState<DemoState[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomIdx, setZoomIdx] = useState<number>(2); // default 100% crisp 1:1 readability
  const [statusNote, setStatusNote] = useState<string>('Saved just now');
  const [utrError, setUtrError] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [isScrollPinned, setIsScrollPinned] = useState<boolean>(false);

  const applyStepState = (step: 0 | 1 | 2 | 3) => {
    setInspectorOpen(true);
    setUtrError('');
    if (step === 0) {
      setView(0);
      setDemo((prev) => (prev.isPaid ? { ...prev, isPaid: false } : prev));
    } else if (step === 1) {
      setView(1);
      setDemo((prev) => (prev.isPaid ? { ...prev, isPaid: false } : prev));
    } else if (step === 2) {
      setView(2);
      setDemo((prev) => (prev.isPaid ? { ...prev, isPaid: false } : prev));
    } else {
      setView(2);
      setDemo((prev) => {
        const sc = getDemoScenario(prev.scenarioId);
        return prev.isPaid && isValidDemoUtr(prev.utr)
          ? prev
          : {
              ...prev,
              isPaid: true,
              utr: isValidDemoUtr(prev.utr) ? prev.utr : sc.sampleUtr,
            };
      });
    }
  };

  useHeroScrollParallax(heroRef, (progress, pinned) => {
    setIsScrollPinned(pinned);
    if (!pinned) return;
    setScrollProgress(progress);

    // Wait for real scroll movement before taking control from initial GST preview.
    if (progress < 0.04) {
      if (lastScrollStepRef.current !== null && lastScrollStepRef.current !== 0) {
        lastScrollStepRef.current = 0;
        applyStepState(0);
      }
      return;
    }

    const nextStep = getScrollStep(progress);
    if (nextStep === lastScrollStepRef.current) return;

    lastScrollStepRef.current = nextStep;
    userInteractedRef.current = true;
    setIsPlaying(false);
    applyStepState(nextStep);
  });

  const activeStage: DemoStage = view === 'clients' ? 1 : view;
  const scenario = useMemo(() => getDemoScenario(demo.scenarioId), [demo.scenarioId]);
  const calc = useMemo(() => calculateDemoInvoice(demo), [demo]);
  const upiUri = useMemo(
    () => buildDemoUpiUri(demo, scenario, calc.netReceivable),
    [demo, scenario, calc.netReceivable],
  );
  const vpaValid = isValidDemoVpa(demo.vpa);
  const isModified = useMemo(
    () => JSON.stringify(demo) !== JSON.stringify(INITIAL_DEMO_STATE),
    [demo],
  );

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DEMO_SCENARIOS;
    return DEMO_SCENARIOS.filter(
      (s) =>
        s.client.toLowerCase().includes(q) ||
        s.project.toLowerCase().includes(q) ||
        s.stateLabel.toLowerCase().includes(q) ||
        s.sacCode.includes(q),
    );
  }, [searchQuery]);

  const flashStatus = (msg: string) => {
    setStatusNote(msg);
    if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => {
      setStatusNote('Saved just now');
      statusTimerRef.current = null;
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!switcherOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwitcherOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen]);

  const markInteracted = () => {
    userInteractedRef.current = true;
    setIsPlaying(false);
  };

  const commitDemo = (updater: (prev: DemoState) => DemoState, note?: string) => {
    markInteracted();
    setDemo((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setPast((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
    if (note) flashStatus(note);
  };

  const selectView = (next: DemoView) => {
    markInteracted();
    setView(next);
    if (next !== 'clients') setInspectorOpen(true);
    setSwitcherOpen(false);
  };

  const loadScenario = (id: string) => {
    const nextScenario = getDemoScenario(id);
    commitDemo(() => createDemoStateFromScenario(nextScenario), `Loaded ${nextScenario.client}`);
    setUtrError('');
    setSwitcherOpen(false);
    setSearchQuery('');
    setView(1);
    setInspectorOpen(true);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    markInteracted();
    const previous = past[past.length - 1]!;
    setPast((h) => h.slice(0, -1));
    setFuture((f) => [demo, ...f.slice(0, 24)]);
    setDemo(previous);
    setUtrError('');
    flashStatus('Undid change');
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    markInteracted();
    const next = future[0]!;
    setFuture((f) => f.slice(1));
    setPast((h) => [...h.slice(-24), demo]);
    setDemo(next);
    setUtrError('');
    flashStatus('Redid change');
  };

  const handleResetDemo = () => {
    commitDemo(() => INITIAL_DEMO_STATE, 'Demo reset');
    setUtrError('');
    setZoomIdx(2);
    setView(1);
    setInspectorOpen(true);
  };

  const copyText = (key: string, text: string, successNote: string) => {
    markInteracted();
    setCopiedKey(key);
    flashStatus(successNote);
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => undefined);
    }
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const handleCycleSupply = () => {
    const order: DemoSupply[] = ['intra', 'inter', 'export'];
    commitDemo((prev) => {
      const idx = order.indexOf(prev.supply);
      return { ...prev, supply: order[(idx + 1) % order.length]! };
    }, 'Tax supply updated');
    setView(1);
    setInspectorOpen(true);
  };

  const handleVerifyUtr = (e: React.FormEvent) => {
    e.preventDefault();
    markInteracted();
    const candidate = demo.utr.trim();
    if (!isValidDemoUtr(candidate)) {
      setUtrError('Enter 12 digits or tap Sample');
      return;
    }
    setUtrError('');
    commitDemo((prev) => ({ ...prev, isPaid: true, utr: candidate }), 'UTR verified · Paid');
  };

  const handleMeadowAction = (action: (typeof MEADOW_CAPABILITIES)[number]['action']) => {
    markInteracted();
    if (action === 'clients') {
      selectView('clients');
    } else if (action === 'agreement') {
      selectView(0);
    } else if (action === 'upi') {
      selectView(2);
    } else if (action === 'intra' || action === 'inter') {
      commitDemo((prev) => ({ ...prev, supply: action }), `Switched to ${SUPPLY_LABEL[action]}`);
      setView(1);
      setInspectorOpen(true);
    } else if (action === 'csv') {
      setView(1);
      setInspectorOpen(true);
      copyText('csv', buildDemoGstr1Csv(scenario, demo, calc), 'GSTR-1 CSV copied');
    }
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Auto-play the workflow tour once after entrance unless reduced motion is set
  // or the visitor has already interacted with the demo.
  useEffect(() => {
    if (!isPlaying) return;
    const timers: number[] = [];
    setView(0);
    setInspectorOpen(true);
    timers.push(window.setTimeout(() => setView(1), 1600));
    timers.push(window.setTimeout(() => setView(2), 3200));
    timers.push(window.setTimeout(() => setIsPlaying(false), 4600));
    return () => timers.forEach(clearTimeout);
  }, [isPlaying]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => {
      if (!userInteractedRef.current) setIsPlaying(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, []);

  const handleProgressStepClick = (step: 0 | 1 | 2 | 3) => {
    markInteracted();
    lastScrollStepRef.current = step;
    applyStepState(step);
    const meta = PROGRESS_STEPS[step];
    const el = heroRef.current;
    if (
      el &&
      meta &&
      isScrollPinned &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const pinnedDistance = el.offsetHeight - window.innerHeight;
      if (pinnedDistance > 80) {
        const trackTop = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: trackTop + pinnedDistance * meta.targetProgress,
          behavior: 'smooth',
        });
      }
    }
  };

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

  const handleAmountChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, '');
    const parsed = cleaned === '' ? 0 : Math.min(9999999, Number.parseInt(cleaned, 10));
    commitDemo((prev) => ({ ...prev, amount: parsed, isPaid: false }));
  };

  const stepAmount = (delta: number) => {
    commitDemo(
      (prev) => ({ ...prev, amount: Math.max(1000, Math.min(9999999, prev.amount + delta)), isPaid: false }),
      'Amount updated',
    );
  };

  const zoomLevel = ZOOM_LEVELS[zoomIdx] ?? 1;
  const statusBadge = demo.isPaid
    ? { label: 'PAID', cls: 'bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0]' }
    : activeStage === 2
      ? { label: 'AWAITING UPI', cls: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]' }
      : { label: 'DRAFT', cls: 'bg-[#F3F4F6] text-[#4B5563] border border-transparent' };

  const portalUrl = `ujrat.ninety5.in/portal/${scenario.portalSlug}`;

  const taxSummaryLine =
    demo.supply === 'export'
      ? 'Export LUT · 0% GST (zero-rated)'
      : demo.supply === 'intra'
        ? `CGST ${formatINRCompact(calc.cgst)} + SGST ${formatINRCompact(calc.sgst)} (SAC ${demo.sacCode})`
        : `IGST ${formatINRCompact(calc.igst)} (${calc.effectiveRate}% · Inter-state)`;

  const activeProgressStep: 0 | 1 | 2 | 3 =
    activeStage === 0 ? 0 : activeStage === 1 ? 1 : demo.isPaid ? 3 : 2;
  const displayProgressPct =
    isScrollPinned
      ? Math.round(scrollProgress * 100)
      : Math.round(((activeProgressStep + 1) / PROGRESS_STEPS.length) * 100);

  return (
    <section
      ref={heroRef}
      className="landing-home-hero-track"
      aria-label="Ujrat hero and interactive workflow walkthrough"
    >
      <div className="landing-hero-cobalt landing-home-hero flex min-h-screen min-h-[100dvh] flex-col pt-[64px] sm:pt-[66px]">
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8">
          <div className="flex-1 min-h-1.5 sm:min-h-2" aria-hidden="true" />

          {/* Centered Editorial Hero Copy */}
          <div className="hero-parallax-copy flex flex-col items-center text-center">
            <h1 className="hero-enter hero-enter-2 hero-editorial-h1 font-editorial max-w-[780px] text-[32px] sm:text-[42px] lg:text-[46px] min-[1400px]:text-[52px] leading-[1.02] tracking-[-0.035em] text-white">
              Free GST Invoicing &amp; Zero-Fee UPI Payments for Indian Freelancers
            </h1>

            <p className="hero-enter hero-enter-3 hero-editorial-sub mt-2 max-w-[600px] text-[13px] sm:text-[13.5px] leading-[1.45] text-white/84">
              Stop losing ~2.4% to payment gateways — proposals, GST invoices, approvals, and direct zero-fee UPI in one workspace.
            </p>

            <div className="hero-enter hero-enter-4 hero-cta-row mt-2.5 sm:mt-3 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              <button
                type="button"
                onClick={handleExploreClick}
                className="inline-flex h-9.5 sm:h-10 items-center justify-center rounded-[3px] bg-[#0B0E14] px-5 text-[12.5px] font-medium text-white shadow-sm transition-colors hover:bg-[#19202D] cursor-pointer"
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
                className="inline-flex h-9.5 sm:h-10 items-center justify-center gap-2 bg-transparent px-2 text-[12.5px] font-medium text-white/85 underline-offset-8 transition-colors hover:text-white hover:underline cursor-pointer disabled:opacity-70"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>{isPlaying ? 'Playing product tour…' : 'Take a product tour'}</span>
              </button>
            </div>

            {/* Interactive Scroll-to-Progress Step Rail */}
            <div className="hero-enter hero-enter-4 hero-progress-rail mt-3 w-full max-w-[680px]">
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-medium">
                {PROGRESS_STEPS.map((item) => {
                  const completed = activeProgressStep > item.step || (item.step === 3 && demo.isPaid);
                  const current = activeProgressStep === item.step && view !== 'clients';
                  return (
                    <button
                      key={item.label}
                      type="button"
                      aria-current={current ? 'step' : undefined}
                      onClick={() => handleProgressStepClick(item.step)}
                      className={`inline-flex items-center gap-1.5 rounded-[3px] px-1.5 py-0.5 transition-colors cursor-pointer ${
                        current
                          ? 'text-white font-semibold'
                          : completed
                            ? 'text-[#BBF7D0] hover:text-white'
                            : 'text-white/62 hover:text-white/90'
                      }`}
                    >
                      <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[9px] transition-colors ${
                          current
                            ? 'bg-white text-[#1240D8] font-bold'
                            : completed
                              ? 'bg-[#22C55E] text-[#052E16]'
                              : 'border border-white/35 text-white/75'
                        }`}
                      >
                        {completed ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : item.step + 1}
                      </span>
                      <span className="hidden sm:inline whitespace-nowrap">{item.label}</span>
                      <span className="sm:hidden whitespace-nowrap">{item.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div
                className="relative mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-white/20"
                role="progressbar"
                aria-label="Hero workflow progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={displayProgressPct}
              >
                <div
                  className={`h-full origin-left rounded-full transition-transform duration-200 ${
                    demo.isPaid ? 'bg-[#86EFAC]' : 'bg-white'
                  }`}
                  style={{ transform: `scaleX(${Math.max(0.06, displayProgressPct / 100)})` }}
                />
              </div>

              <p className="m-0 mt-1 hidden md:block text-[10.5px] font-medium text-white/72">
                {demo.isPaid
                  ? 'All steps complete · Keep scrolling to explore Ujrat'
                  : isScrollPinned
                    ? 'Scroll down to progress through every step'
                    : 'Click any step above or edit the live workspace below'}
              </p>
            </div>
          </div>

          <div className="flex-[0.35] min-h-2 sm:min-h-3" aria-hidden="true" />

        {/* Interactive Desktop SaaS Application Window nestled into the Meadow Horizon */}
        <div className="hero-enter hero-enter-3 hero-parallax-window relative z-10 mx-auto w-full max-w-[980px]">
          <div className="overflow-hidden rounded-t-[8px] border border-white/45 bg-white text-[#111827] shadow-[0_32px_80px_-16px_rgba(3,14,62,0.62)]">
            <div className="flex min-h-[340px]">
              {/* Left App Sidebar */}
              {sidebarOpen && (
                <aside className="hidden sm:flex w-[196px] shrink-0 flex-col border-r border-[#EAECEF] bg-white">
                  <div className="flex h-9 items-center justify-between border-b border-[#F1F3F5] px-3.5">
                    <UjratLogo size={16} showText />
                    <button
                      type="button"
                      onClick={() => {
                        markInteracted();
                        setSidebarOpen(false);
                      }}
                      aria-label="Collapse preview sidebar"
                      className="rounded-[3px] p-0.5 text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#374151] cursor-pointer"
                    >
                      <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Working Client / Workflow Search */}
                  <div className="relative mx-2.5 mt-2 mb-1">
                    <label htmlFor="hero-demo-search" className="sr-only">
                      Search demo clients and workflows
                    </label>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-[#9CA3AF]"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-demo-search"
                      type="text"
                      value={searchQuery}
                      onFocus={markInteracted}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setSearchQuery('');
                      }}
                      placeholder="Search clients..."
                      className="h-7 w-full rounded-[4px] border border-[#E5E7EB] bg-[#FAFAFB] pr-6 pl-6.5 text-[11px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-primary focus:bg-white focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-[#9CA3AF] hover:text-[#374151] cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}

                    {searchQuery.trim() && (
                      <div className="absolute inset-x-0 top-8 z-30 rounded-[5px] border border-[#E5E7EB] bg-white p-1 shadow-lg">
                        {filteredScenarios.length > 0 ? (
                          filteredScenarios.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => loadScenario(item.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-[3px] px-2 py-1.5 text-left text-[10.5px] text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                            >
                              <span className="truncate font-medium">{item.client}</span>
                              <span className="shrink-0 font-mono text-[9.5px] text-[#6B7280]">
                                {formatINRCompact(item.amount)}
                              </span>
                            </button>
                          ))
                        ) : (
                          <p className="m-0 px-2 py-1.5 text-[10.5px] text-[#6B7280]">
                            No matching client
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="m-0 px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#9CA3AF]">
                    Workspace
                  </p>

                  <nav aria-label="Workspace preview navigation" className="space-y-0.5 px-2">
                    {SIDEBAR_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = view === item.key;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => selectView(item.key)}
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
                          {item.badge && (
                            <span className="rounded-[3px] bg-[#E5E7EB]/80 px-1.5 py-0.2 font-mono text-[9.5px] font-medium text-[#374151]">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>

                  {/* Live Gateway Fee Savings Readout (sits comfortably above meadow crest) */}
                  <div className="hero-sidebar-savings mt-auto mb-16 min-[1400px]:mb-20 mx-2.5 rounded-[5px] border border-[#E5E7EB] bg-[#FAFBFD] p-2.5 text-left">
                    <p className="m-0 text-[9.5px] font-medium text-[#6B7280]">
                      Gateway fee saved (~2.4%)
                    </p>
                    <p className="m-0 mt-0.5 tabular-amount text-[14px] font-semibold text-[#15803D]">
                      {formatINRCompact(calc.gatewayFeeSaved)}
                    </p>
                    <p className="m-0 mt-0.5 text-[9.5px] text-[#9CA3AF]">
                      with direct ₹0 UPI
                    </p>
                  </div>
                </aside>
              )}

              {/* Main Workspace Panel */}
              <div className="flex flex-1 min-w-0 flex-col bg-white">
                {/* Top App Bar */}
                <div className="flex h-9 items-center justify-between gap-2 border-b border-[#EAECEF] px-3 sm:px-4">
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[#6B7280]">
                    {!sidebarOpen && (
                      <button
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        aria-label="Expand preview sidebar"
                        className="hidden sm:inline-flex rounded-[3px] p-0.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
                      >
                        <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <span className="hidden sm:inline">Projects</span>
                    <span className="hidden sm:inline" aria-hidden="true">/</span>

                    {/* Interactive Client Scenario Switcher */}
                    <div ref={switcherRef} className="relative min-w-0">
                      <button
                        type="button"
                        aria-expanded={switcherOpen}
                        aria-haspopup="listbox"
                        onClick={() => {
                          markInteracted();
                          setSwitcherOpen((open) => !open);
                        }}
                        className="inline-flex max-w-full items-center gap-1 rounded-[4px] border border-transparent px-1.5 py-0.5 text-[11px] font-medium text-[#111827] hover:border-[#E5E7EB] hover:bg-[#F9FAFB] cursor-pointer"
                      >
                        <span className="truncate">{scenario.client}</span>
                        <ChevronDown className="h-3 w-3 shrink-0 text-[#6B7280]" aria-hidden="true" />
                      </button>

                      {switcherOpen && (
                        <div
                          role="listbox"
                          aria-label="Switch demo client scenario"
                          className="absolute top-7 left-0 z-40 w-[238px] rounded-[6px] border border-[#E5E7EB] bg-white p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.18)]"
                        >
                          {DEMO_SCENARIOS.map((item) => {
                            const selected = item.id === scenario.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => loadScenario(item.id)}
                                className={`flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                                  selected ? 'bg-[#EEF4FF] text-[#111827]' : 'text-[#374151] hover:bg-[#F9FAFB]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="m-0 truncate text-[11px] font-semibold">{item.client}</p>
                                  <p className="m-0 truncate text-[9.5px] text-[#6B7280]">
                                    {SUPPLY_LABEL[item.supply]} · SAC {item.sacCode}
                                  </p>
                                </div>
                                <span className="shrink-0 tabular-amount text-[10.5px] font-semibold text-[#111827]">
                                  {formatINRCompact(item.amount)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <span className="hidden sm:inline" aria-hidden="true">/</span>
                    <span className="hidden sm:inline font-semibold text-[#111827] whitespace-nowrap">
                      {view === 'clients' ? 'Clients' : 'Workflows'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {isModified && (
                      <button
                        type="button"
                        onClick={handleResetDemo}
                        aria-label="Reset demo"
                        title="Reset demo"
                        className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-white px-1.5 text-[10px] font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827] cursor-pointer"
                      >
                        <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                        <span className="hidden md:inline">Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCycleSupply}
                      title="Click to cycle CGST+SGST, IGST, and Export LUT"
                      className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-medium text-[#374151] hover:border-primary/40 hover:bg-[#F8FAFF] cursor-pointer"
                    >
                      <span>{demo.supply === 'export' ? 'LUT Ready' : 'GST Ready'}</span>
                      <BadgeCheck className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                    </button>
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[9.5px] font-semibold text-white">
                      MR
                    </span>
                  </div>
                </div>

                {/* Secondary Action Toolbar */}
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F3F5] bg-white px-3 sm:px-4 py-1.5">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => selectView(view === 'clients' ? 1 : (Math.max(0, activeStage - 1) as DemoStage))}
                      aria-label="Previous workflow step"
                      className="rounded-[3px] p-0.5 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                    <span className="truncate text-[11.5px] sm:text-[12px] font-semibold text-[#111827]">
                      {view === 'clients' ? 'Sample Clients' : scenario.project}
                    </span>
                    {view === 'clients' ? (
                      <span className="rounded-[3px] bg-[#EEF4FF] px-1.5 py-0.5 font-mono text-[9px] font-semibold whitespace-nowrap text-primary">
                        {DEMO_SCENARIOS.length} PRESETS
                      </span>
                    ) : (
                      <span className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[9px] font-semibold whitespace-nowrap ${statusBadge.cls}`}>
                        {statusBadge.label}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {view !== 'clients' && (
                      <span
                        aria-live="polite"
                        className="hidden md:inline-flex items-center gap-1 text-[10.5px] font-medium text-[#15803D]"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {statusNote}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        markInteracted();
                        flashStatus('Draft saved');
                      }}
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

                {/* Mobile View Tabs (mirrors desktop sidebar) */}
                <div className="grid grid-cols-4 border-b border-[#EAECEF] bg-[#FAFBFD] sm:hidden" role="group" aria-label="Demo steps">
                  {([
                    { key: 0, label: 'Scope' },
                    { key: 1, label: 'GST' },
                    { key: 2, label: 'UPI' },
                    { key: 'clients', label: 'Clients' },
                  ] as const).map((tab) => {
                    const active = view === tab.key;
                    return (
                      <button
                        key={tab.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectView(tab.key)}
                        className={`py-1.5 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-b-2 border-primary bg-white text-primary'
                            : 'text-[#6B7280]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Dot-Grid Interactive Canvas */}
                <div className="hero-canvas-grid hero-canvas-area relative flex-1 px-3 pt-2.5 pb-16 sm:px-5 sm:pb-16 min-[1400px]:pt-3 min-[1400px]:pb-20">
                  {view === 'clients' ? (
                    <div className="animate-fade-in space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="m-0 text-[12px] font-semibold text-[#111827]">
                            Load a sample client into the live workflow
                          </p>
                          <p className="m-0 text-[10.5px] text-[#6B7280]">
                            Each preset updates state code, SAC, GST split, TDS, and UPI QR instantly.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectView(1)}
                          className="rounded-[4px] border border-[#E5E7EB] bg-white px-2 py-1 text-[10.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
                        >
                          Back to canvas
                        </button>
                      </div>

                      <div className="overflow-hidden rounded-[6px] border border-[#E5E7EB] bg-white shadow-2xs">
                        <div className="divide-y divide-[#F1F3F5]">
                          {filteredScenarios.map((item) => {
                            const selected = item.id === scenario.id;
                            const itemCalc = calculateDemoInvoice(createDemoStateFromScenario(item));
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => loadScenario(item.id)}
                                className={`flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left transition-colors cursor-pointer ${
                                  selected ? 'bg-[#EEF4FF]/70' : 'hover:bg-[#F9FAFB]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[10px] font-semibold text-primary">
                                    {item.initials}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="m-0 truncate text-[11.5px] font-semibold text-[#111827]">
                                      {item.client}
                                    </p>
                                    <p className="m-0 truncate text-[10px] text-[#6B7280]">
                                      {item.project} · {item.stateLabel}
                                    </p>
                                  </div>
                                </div>

                                <div className="hidden md:flex items-center gap-2 shrink-0">
                                  <span className="rounded-[3px] border border-[#E5E7EB] bg-[#FAFBFD] px-1.5 py-0.5 font-mono text-[9.5px] text-[#374151]">
                                    {SUPPLY_LABEL[item.supply]}
                                  </span>
                                  <span className="font-mono text-[9.5px] text-[#6B7280]">
                                    SAC {item.sacCode}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <div className="text-right">
                                    <p className="m-0 tabular-amount text-[11.5px] font-semibold text-[#111827]">
                                      {formatINRCompact(itemCalc.netReceivable)}
                                    </p>
                                    <p className="m-0 text-[9.5px] text-[#15803D]">
                                      Saves {formatINRCompact(itemCalc.gatewayFeeSaved)}
                                    </p>
                                  </div>
                                  <span className="rounded-[3px] bg-[#0B0E14] px-2 py-1 text-[9.5px] font-medium text-white">
                                    Load
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                          {filteredScenarios.length === 0 && (
                            <p className="m-0 px-3 py-5 text-center text-[11px] text-[#6B7280]">
                              No demo clients match “{searchQuery}”.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Canvas Mini-Toolbar */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-0.5 rounded-[4px] border border-[#E5E7EB] bg-white p-0.5 text-[#6B7280] shadow-2xs">
                          <button
                            type="button"
                            onClick={handleUndo}
                            disabled={past.length === 0}
                            aria-label="Undo demo change"
                            className="rounded-[3px] p-1 hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Undo2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="h-3 w-px bg-[#E5E7EB]" aria-hidden="true" />
                          <button
                            type="button"
                            onClick={handleRedo}
                            disabled={future.length === 0}
                            aria-label="Redo demo change"
                            className="rounded-[3px] p-1 hover:bg-[#F3F4F6] hover:text-[#111827] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Redo2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {!inspectorOpen && (
                            <button
                              type="button"
                              onClick={() => setInspectorOpen(true)}
                              className="rounded-[4px] border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] cursor-pointer"
                            >
                              Open inspector
                            </button>
                          )}

                          <div className="inline-flex items-center rounded-[4px] border border-[#E5E7EB] bg-white px-0.5 py-0.5 font-mono text-[10px] text-[#4B5563] shadow-2xs">
                            <button
                              type="button"
                              onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
                              disabled={zoomIdx === 0}
                              aria-label="Zoom out workflow"
                              className="rounded-[2px] px-1.5 hover:bg-[#F3F4F6] disabled:opacity-35 cursor-pointer"
                            >
                              −
                            </button>
                            <span className="min-w-[34px] text-center">{Math.round(zoomLevel * 100)}%</span>
                            <button
                              type="button"
                              onClick={() => setZoomIdx((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
                              disabled={zoomIdx === ZOOM_LEVELS.length - 1}
                              aria-label="Zoom in workflow"
                              className="rounded-[2px] px-1.5 hover:bg-[#F3F4F6] disabled:opacity-35 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Connected Workflow Nodes + Right Inspector */}
                      <div className="relative mt-2.5 flex flex-col md:flex-row md:items-start md:justify-between gap-3 md:gap-4">
                        <div
                          className="relative flex-1 min-w-0 max-w-[430px] origin-top-left transition-transform duration-200"
                          style={{ transform: zoomLevel === 1 ? undefined : `scale(${zoomLevel})` }}
                        >
                          {/* Node 1: Scope & Agreement */}
                          <button
                            type="button"
                            onClick={() => selectView(0)}
                            className={`relative w-full max-w-[248px] rounded-[6px] border bg-white p-2 text-left shadow-[0_2px_8px_rgba(15,23,42,0.05)] transition-all cursor-pointer ${
                              activeStage === 0
                                ? 'border-primary ring-2 ring-primary/15'
                                : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                                <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#EEF2FF] text-primary">
                                  <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                                </span>
                                Trigger · Scope {demo.scopeSigned ? 'Signed' : 'Pending'}
                              </span>
                              <span
                                className={`rounded-[3px] px-1 py-0.2 font-mono text-[8.5px] font-semibold ${
                                  demo.scopeSigned
                                    ? 'bg-[#ECFDF5] text-[#15803D]'
                                    : 'bg-[#FFFBEB] text-[#B45309]'
                                }`}
                              >
                                {demo.scopeSigned ? 'OK' : 'WAIT'}
                              </span>
                            </div>
                            <p className="m-0 mt-1 text-[10.5px] text-[#6B7280] truncate">
                              {scenario.client} · {formatINRCompact(calc.taxable)} base fee
                            </p>
                          </button>

                          {/* Curved Connector 1 -> 2 (dot anchored to curve origin so it never drifts) */}
                          <svg
                            viewBox="0 0 100 18"
                            className="relative z-10 ml-24 sm:ml-[120px] h-4 w-24 overflow-visible text-[#CBD5E1]"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M4 0 C4 10, 88 8, 88 18"
                              stroke={activeStage >= 1 ? '#154ECC' : 'currentColor'}
                              strokeWidth="1.5"
                              strokeDasharray={activeStage >= 1 ? undefined : '3 3'}
                            />
                            <circle
                              cx="4"
                              cy="0"
                              r="4"
                              fill="#154ECC"
                              stroke="#ffffff"
                              strokeWidth="1.75"
                            />
                          </svg>

                          {/* Node 2: GST Invoice */}
                          <button
                            type="button"
                            onClick={() => selectView(1)}
                            className={`relative ml-4 sm:ml-16 w-[calc(100%-1rem)] sm:w-full max-w-[272px] rounded-[6px] border bg-white p-2 text-left shadow-[0_6px_18px_rgba(20,64,214,0.1)] transition-all cursor-pointer ${
                              activeStage === 1
                                ? 'border-primary ring-2 ring-primary/15'
                                : 'border-[#E5E7EB] hover:border-[#CBD5E1]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                                  <FileText className="h-2.5 w-2.5" aria-hidden="true" />
                                </span>
                                Issue GST Invoice · {formatINRCompact(calc.grandTotal)}
                              </span>
                            </div>
                            <p className="m-0 mt-1 text-[10.5px] text-[#6B7280] truncate">
                              {taxSummaryLine}
                              {calc.tdsAmount > 0 ? ` · TDS −${formatINRCompact(calc.tdsAmount)}` : ''}
                            </p>
                          </button>

                          {/* Curved Connector 2 -> 3 (dot anchored to curve origin so it never drifts) */}
                          <svg
                            viewBox="0 0 100 18"
                            className="relative z-10 ml-20 sm:ml-[116px] h-4 w-24 overflow-visible text-[#CBD5E1]"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M84 0 C84 10, 12 8, 12 18"
                              stroke={demo.isPaid ? '#15803D' : activeStage >= 2 ? '#154ECC' : 'currentColor'}
                              strokeWidth="1.5"
                              strokeDasharray={demo.isPaid || activeStage >= 2 ? undefined : '3 3'}
                            />
                            <circle
                              cx="84"
                              cy="0"
                              r="4"
                              fill={demo.isPaid ? '#15803D' : '#154ECC'}
                              stroke="#ffffff"
                              strokeWidth="1.75"
                            />
                          </svg>

                          {/* Node 3: Direct UPI Settlement + Deliverable Gate */}
                          <button
                            type="button"
                            onClick={() => selectView(2)}
                            className={`ml-2 sm:ml-8 w-[calc(100%-0.5rem)] sm:w-full max-w-[260px] rounded-[6px] border bg-white p-2 text-left shadow-xs transition-all cursor-pointer ${
                              activeStage === 2 || demo.isPaid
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
                              <span className="tabular-amount font-mono text-[9.5px] font-semibold text-[#15803D]">
                                {formatINRCompact(calc.netReceivable)}
                              </span>
                            </div>
                            <p className="m-0 mt-1 flex items-center gap-1.5 text-[10px] text-[#6B7280]">
                              {demo.isPaid ? (
                                <LockOpen className="h-3 w-3 shrink-0 text-[#15803D]" aria-hidden="true" />
                              ) : (
                                <LockKeyhole className="h-3 w-3 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                              )}
                              <span className="truncate">
                                {demo.isPaid
                                  ? `UTR verified · ${scenario.deliverableFile} unlocked`
                                  : `UTR pending · ${scenario.deliverableFile} gated`}
                              </span>
                            </p>
                          </button>
                        </div>

                        {/* Floating Right Inspector Panel */}
                        {inspectorOpen && (
                          <div className="w-full md:w-[278px] shrink-0 rounded-[6px] border border-[#E5E7EB] bg-white p-2.5 text-left shadow-[0_10px_28px_rgba(15,23,42,0.08)]">
                            <div className="flex items-center justify-between border-b border-[#F1F3F5] pb-1.5">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111827]">
                                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F59E0B] text-white">
                                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                </span>
                                {activeStage === 0 && 'Agreement'}
                                {activeStage === 1 && 'Validate GST'}
                                {activeStage === 2 && 'UPI Settlement'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setInspectorOpen(false)}
                                aria-label="Close inspector"
                                className="rounded-[3px] p-0.5 text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#374151] cursor-pointer"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>

                            <div key={activeStage} className="animate-slide-up">
                              {/* Stage 0: Agreement & Scope Controls */}
                              {activeStage === 0 && (
                                <div className="mt-2 space-y-2 text-[10.5px]">
                                  <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[#EAECEF] bg-[#FAFBFD] px-2 py-1">
                                    <span className="truncate font-mono text-[9.5px] text-[#4B5563]">
                                      {portalUrl}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => copyText('portal', `https://${portalUrl}`, 'Portal link copied')}
                                      className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary hover:underline cursor-pointer"
                                    >
                                      <Copy className="h-2.5 w-2.5" aria-hidden="true" />
                                      {copiedKey === 'portal' ? 'Copied' : 'Copy'}
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 gap-1.5">
                                    <label className="block">
                                      <span className="text-[9.5px] font-medium text-[#6B7280]">Service / SAC Code</span>
                                      <div className="relative mt-0.5">
                                        <select
                                          value={demo.sacCode}
                                          onChange={(e) => commitDemo((prev) => ({ ...prev, sacCode: e.target.value }), 'SAC updated')}
                                          className="h-7 w-full appearance-none rounded-[4px] border border-[#E5E7EB] bg-white pr-6 pl-2 text-[10.5px] text-[#111827] focus:border-primary focus:outline-none"
                                        >
                                          {DEMO_SAC_PRESETS.map((preset) => (
                                            <option key={preset.code} value={preset.code}>
                                              {preset.code} · {preset.category}
                                            </option>
                                          ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute top-1/2 right-1.5 h-3 w-3 -translate-y-1/2 text-[#6B7280]" aria-hidden="true" />
                                      </div>
                                    </label>

                                    <div className="flex items-end gap-1">
                                      <label className="flex-1 min-w-0">
                                        <span className="text-[9.5px] font-medium text-[#6B7280]">Base Fee</span>
                                        <div className="relative mt-0.5">
                                          <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-[10.5px] text-[#6B7280]">₹</span>
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            value={demo.amount}
                                            onChange={(e) => handleAmountChange(e.target.value)}
                                            className="h-7 w-full rounded-[4px] border border-[#E5E7EB] bg-white pr-2 pl-4.5 tabular-amount text-[11px] font-medium text-[#111827] focus:border-primary focus:outline-none"
                                          />
                                        </div>
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => stepAmount(-5000)}
                                        className="h-7 rounded-[4px] border border-[#E5E7EB] bg-[#FAFBFD] px-2 text-[10px] font-medium text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                                      >
                                        −5k
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => stepAmount(10000)}
                                        className="h-7 rounded-[4px] border border-[#E5E7EB] bg-[#FAFBFD] px-2 text-[10px] font-medium text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                                      >
                                        +10k
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2 pt-0.5">
                                    <button
                                      type="button"
                                      aria-pressed={demo.scopeSigned}
                                      onClick={() =>
                                        commitDemo(
                                          (prev) => ({ ...prev, scopeSigned: !prev.scopeSigned }),
                                          demo.scopeSigned ? 'Marked pending' : 'Scope signed',
                                        )
                                      }
                                      className={`flex-1 rounded-[4px] px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                                        demo.scopeSigned
                                          ? 'bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0]'
                                          : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                                      }`}
                                    >
                                      {demo.scopeSigned ? 'ACCEPTED' : 'PENDING'} · {formatINRCompact(calc.taxable)}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => selectView(1)}
                                      className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B0E14] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-[#1E2532] cursor-pointer"
                                    >
                                      GST <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Stage 1: Full Interactive GST + TDS Preview */}
                              {activeStage === 1 && (
                                <div className="mt-2 space-y-2 text-[10.5px]">
                                  <div
                                    className="grid grid-cols-3 rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] p-0.5 text-[9.5px]"
                                    role="group"
                                    aria-label="Place of supply"
                                  >
                                    {([
                                      { id: 'intra', label: 'CGST+SGST' },
                                      { id: 'inter', label: 'IGST' },
                                      { id: 'export', label: 'Export LUT' },
                                    ] as const).map((opt) => (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        aria-pressed={demo.supply === opt.id}
                                        onClick={() =>
                                          commitDemo(
                                            (prev) => ({ ...prev, supply: opt.id }),
                                            `Switched to ${SUPPLY_LABEL[opt.id]}`,
                                          )
                                        }
                                        className={`rounded-[3px] py-1 font-medium cursor-pointer transition-colors ${
                                          demo.supply === opt.id
                                            ? 'bg-[#0B0E14] text-white'
                                            : 'text-[#6B7280] hover:text-[#111827]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>

                                  <div className="grid grid-cols-3 gap-1.5">
                                    <label className="col-span-1">
                                      <span className="text-[9.5px] font-medium text-[#6B7280]">Amount</span>
                                      <div className="relative mt-0.5">
                                        <span className="pointer-events-none absolute top-1/2 left-1.5 -translate-y-1/2 text-[10px] text-[#6B7280]">₹</span>
                                        <input
                                          type="text"
                                          inputMode="numeric"
                                          aria-label="Invoice base amount"
                                          value={demo.amount}
                                          onChange={(e) => handleAmountChange(e.target.value)}
                                          className="h-6.5 w-full rounded-[4px] border border-[#E5E7EB] bg-white pr-1 pl-4 tabular-amount text-[10.5px] font-medium text-[#111827] focus:border-primary focus:outline-none"
                                        />
                                      </div>
                                    </label>
                                    <label className="col-span-1">
                                      <span className="text-[9.5px] font-medium text-[#6B7280]">GST Slab</span>
                                      <div className="relative mt-0.5">
                                        <select
                                          aria-label="GST rate"
                                          value={demo.supply === 'export' ? 0 : demo.gstRate}
                                          disabled={demo.supply === 'export'}
                                          onChange={(e) =>
                                            commitDemo(
                                              (prev) => ({ ...prev, gstRate: Number(e.target.value) }),
                                              `GST set to ${e.target.value}%`,
                                            )
                                          }
                                          className="h-6.5 w-full appearance-none rounded-[4px] border border-[#E5E7EB] bg-white pr-5 pl-1.5 text-[10.5px] text-[#111827] disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF] focus:border-primary focus:outline-none"
                                        >
                                          {DEMO_GST_RATES.map((rate) => (
                                            <option key={rate} value={rate}>
                                              {rate}%
                                            </option>
                                          ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute top-1/2 right-1 h-3 w-3 -translate-y-1/2 text-[#6B7280]" aria-hidden="true" />
                                      </div>
                                    </label>
                                    <label className="col-span-1">
                                      <span className="text-[9.5px] font-medium text-[#6B7280]">TDS</span>
                                      <div className="relative mt-0.5">
                                        <select
                                          aria-label="TDS deduction"
                                          value={demo.supply === 'export' ? 'NONE' : demo.tds}
                                          disabled={demo.supply === 'export'}
                                          onChange={(e) =>
                                            commitDemo(
                                              (prev) => ({ ...prev, tds: e.target.value as DemoTdsKey }),
                                              'TDS updated',
                                            )
                                          }
                                          className="h-6.5 w-full appearance-none rounded-[4px] border border-[#E5E7EB] bg-white pr-4.5 pl-1.5 text-[10px] text-[#111827] disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF] focus:border-primary focus:outline-none"
                                        >
                                          {DEMO_TDS_OPTIONS.map((opt) => (
                                            <option key={opt.key} value={opt.key}>
                                              {opt.key === 'NONE' ? 'None' : opt.key === '194J_TECH' ? '194J 2%' : `${opt.key} ${opt.rate}%`}
                                            </option>
                                          ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute top-1/2 right-1 h-3 w-3 -translate-y-1/2 text-[#6B7280]" aria-hidden="true" />
                                      </div>
                                    </label>
                                  </div>

                                  <div
                                    key={`${demo.supply}-${demo.gstRate}-${demo.tds}`}
                                    className="animate-fade-in space-y-1 rounded-[4px] border border-[#F1F3F5] bg-[#F8FAFC] px-2.5 py-1.5 tabular-amount text-[10.5px] text-[#111827]"
                                  >
                                    <div className="flex justify-between text-[#6B7280]">
                                      <span>Subtotal</span>
                                      <span className="font-medium text-[#111827]">{formatINRCompact(calc.taxable)}</span>
                                    </div>
                                    <div className="flex justify-between text-[#6B7280]">
                                      <span>
                                        {demo.supply === 'export'
                                          ? 'Export LUT'
                                          : demo.supply === 'intra'
                                            ? 'CGST + SGST'
                                            : `IGST (${calc.effectiveRate}%)`}
                                      </span>
                                      <span className="font-medium text-[#111827]">
                                        {demo.supply === 'export'
                                          ? '₹0 (0%)'
                                          : demo.supply === 'intra'
                                            ? `${formatINRCompact(calc.cgst)} × 2`
                                            : formatINRCompact(calc.igst)}
                                      </span>
                                    </div>
                                    {calc.tdsAmount > 0 && (
                                      <div className="flex justify-between text-[#B45309]">
                                        <span>TDS ({calc.tdsRate}%)</span>
                                        <span className="font-medium">−{formatINRCompact(calc.tdsAmount)}</span>
                                      </div>
                                    )}
                                    <div className="flex justify-between border-t border-[#E5E7EB] pt-1 font-bold text-primary">
                                      <span>{calc.tdsAmount > 0 ? 'Net receivable' : 'Total'}</span>
                                      <span>{formatINRCompact(calc.netReceivable)}</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => copyText('csv', buildDemoGstr1Csv(scenario, demo, calc), 'GSTR-1 CSV copied')}
                                      className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-white px-2 py-1 text-[10px] font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
                                    >
                                      <Download className="h-2.5 w-2.5" aria-hidden="true" />
                                      {copiedKey === 'csv' ? 'Copied CSV' : 'GSTR-1 CSV'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => selectView(2)}
                                      className="inline-flex items-center gap-1 rounded-[4px] bg-[#0B0E14] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-[#1E2532] cursor-pointer"
                                    >
                                      UPI QR <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Stage 2: Live UPI QR + Editable VPA + UTR Simulator */}
                              {activeStage === 2 && (
                                <div className="mt-2 space-y-2 text-[10.5px]">
                                  <div className="flex items-center gap-2.5">
                                    <div className="shrink-0 rounded-[4px] border border-[#E5E7EB] bg-white p-1 shadow-2xs">
                                      <QRCodeSVG value={upiUri} size={58} level="M" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <label className="block">
                                        <span className="flex items-center justify-between text-[9px] font-medium text-[#6B7280]">
                                          <span>Demo UPI ID</span>
                                          <span className="text-[#9CA3AF]">preview only</span>
                                        </span>
                                        <input
                                          type="text"
                                          aria-label="Demo UPI ID"
                                          value={demo.vpa}
                                          onChange={(e) => {
                                            markInteracted();
                                            setDemo((prev) => ({ ...prev, vpa: e.target.value }));
                                          }}
                                          className={`mt-0.5 h-6.5 w-full rounded-[4px] border bg-white px-1.5 font-mono text-[10px] text-[#111827] focus:outline-none ${
                                            vpaValid ? 'border-[#E5E7EB] focus:border-primary' : 'border-[#F59E0B]'
                                          }`}
                                        />
                                      </label>
                                      <div className="flex items-center justify-between gap-1 text-[9.5px]">
                                        <span className="tabular-amount font-semibold text-[#111827]">
                                          {formatINRCompact(calc.netReceivable)} · ₹0 fee
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => copyText('upi', upiUri, 'UPI link copied')}
                                          className="font-semibold text-primary hover:underline cursor-pointer"
                                        >
                                          {copiedKey === 'upi' ? 'Copied' : 'Copy URI'}
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {demo.isPaid ? (
                                    <div className="space-y-1.5 rounded-[4px] border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-1.5">
                                      <p className="m-0 tabular-amount text-[10.5px] font-semibold text-[#15803D]">
                                        Paid {formatINRCompact(calc.netReceivable)} · ₹0 commission
                                      </p>
                                      <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#166534]">
                                        <span className="truncate font-mono">UTR {demo.utr || scenario.sampleUtr}</span>
                                        <button
                                          type="button"
                                          onClick={() => commitDemo((prev) => ({ ...prev, isPaid: false }), 'Reverted to due')}
                                          className="font-semibold underline cursor-pointer shrink-0"
                                        >
                                          Revert
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <form onSubmit={handleVerifyUtr} className="space-y-1.5">
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="text"
                                          inputMode="numeric"
                                          maxLength={12}
                                          aria-label="12-digit UTR reference"
                                          value={demo.utr}
                                          onChange={(e) => {
                                            markInteracted();
                                            setUtrError('');
                                            setDemo((prev) => ({ ...prev, utr: e.target.value.replace(/\D/g, '').slice(0, 12) }));
                                          }}
                                          placeholder="12-digit UTR"
                                          className="h-6.5 flex-1 min-w-0 rounded-[4px] border border-[#E5E7EB] bg-white px-1.5 font-mono text-[10px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-primary focus:outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            markInteracted();
                                            setUtrError('');
                                            setDemo((prev) => ({ ...prev, utr: scenario.sampleUtr }));
                                          }}
                                          className="h-6.5 rounded-[4px] border border-[#E5E7EB] bg-[#FAFBFD] px-2 text-[9.5px] font-medium text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                                        >
                                          Sample
                                        </button>
                                      </div>
                                      {utrError && (
                                        <p className="m-0 text-[9.5px] font-medium text-[#B45309]">{utrError}</p>
                                      )}
                                      <button
                                        type="submit"
                                        className="w-full rounded-[4px] bg-[#15803D] py-1 text-[10px] font-semibold text-white hover:bg-[#166534] cursor-pointer"
                                      >
                                        Verify UTR &amp; Mark Paid
                                      </button>
                                    </form>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="hidden md:flex items-center justify-between gap-2 mt-2 border-t border-[#F1F3F5] pt-1.5 text-[9.5px]">
                              <span className="text-[#9CA3AF]">Fee saved vs 2.4%</span>
                              <span className="tabular-amount font-semibold text-[#15803D]">
                                {formatINRCompact(calc.gatewayFeeSaved)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rolling Sunlit Meadow Edge (real <img> layer) + Progressive Blur Scrim + Interactive Capabilities Strip */}
      <div className="landing-meadow-horizon">
        <img
          src="/landing-meadow.webp"
          alt=""
          aria-hidden="true"
          width={1440}
          height={480}
          fetchPriority="high"
          decoding="async"
          className="meadow-top-fade hero-meadow-img hero-parallax-meadow pointer-events-none absolute inset-x-0 bottom-0 h-[265px] sm:h-[235px] lg:h-[245px] w-full object-cover sm:object-fill object-bottom select-none"
        />
        <div
          aria-hidden="true"
          className="progressive-blur-bottom pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-24 bg-gradient-to-t from-[#092105]/92 via-[#0F3608]/58 to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 sm:gap-x-8 sm:gap-y-2">
            {MEADOW_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleMeadowAction(item.action)}
                  className="inline-flex items-center gap-1.5 sm:gap-2 rounded-[3px] px-1 py-0.5 text-[11px] sm:text-[12.5px] font-semibold tracking-[-0.01em] text-white/92 drop-shadow-xs transition-colors hover:text-white hover:underline underline-offset-4 cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5 text-white/85" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </div>
    </section>
  );
};

export default HeroShowcase;
