import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useHasStoredSession } from '@/shared/hooks/useHasStoredSession';
import { lockBodyScroll } from '@/shared/lib/scrollLock';
import { Button } from './Button';
import { UjratLogo } from './UjratLogo';
import { Menu, X } from 'lucide-react';

interface UniversalNavbarProps {
  activePath?: string;
  cobaltHero?: boolean;
}

export const UniversalNavbar: React.FC<UniversalNavbarProps> = ({
  activePath = '',
  cobaltHero = activePath !== '/404',
}) => {
  const navigate = useNavigate();
  const hasSession = useHasStoredSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const unlock = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        requestAnimationFrame(() => menuButtonRef.current?.focus());
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!cobaltHero) {
      setIsScrolled(false);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const heroTrack = document.querySelector<HTMLElement>('.landing-home-hero-track');
      const hero = heroTrack ?? document.querySelector<HTMLElement>('.landing-hero-cobalt');
      if (hero) {
        const innerHero = heroTrack?.querySelector<HTMLElement>('.landing-home-hero') ?? hero;
        const isPinnedTrack = window.getComputedStyle(innerHero).position === 'sticky';
        const rect = hero.getBoundingClientRect();
        // Stay cobalt while the sticky hero track sits behind the navbar; on normal
        // unpinned scrolls (mobile / reduced motion) switch once past the top copy.
        setIsScrolled(isPinnedTrack ? rect.bottom <= 68 : window.scrollY > 40);
        return;
      }
      setIsScrolled(window.scrollY > 40);
    };
    update();
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [cobaltHero]);

  const overHero = cobaltHero && !isScrolled;

  // Slashed because that is the URL Cloudflare Pages serves (see prerender.mjs);
  // a bare /pricing costs a 308 hop from the static HTML Google crawls.
  const navLinks = [
    { name: 'Features', href: '/features/' },
    { name: 'Use cases', href: '/use-cases/' },
    { name: 'GST engine', href: '/gst/' },
    { name: 'Pricing', href: '/pricing/' },
    { name: 'UPI payments', href: '/upi/' },
    { name: 'Resources', href: '/docs/' },
  ];
  const samePath = (p: string) => p.replace(/\/+$/, '') || '/';

  const handleAnchorOrRoute = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      setMobileMenuOpen(false);
      const target = document.getElementById(href.slice(1));
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setMobileMenuOpen(false);
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-50 w-full progressive-blur-nav transition-colors duration-200 ${
          cobaltHero ? '-mb-16 ' : ''
        }${overHero ? '' : 'is-light'}`}
      >
        {/* Multi-step tokenized progressive blur extending seamlessly past the navbar height */}
        <div
          aria-hidden="true"
          className="progressive-blur-nav-surface"
          data-tone={overHero ? 'cobalt' : 'light'}
        >
          <span className="progressive-blur-layer progressive-blur-layer--top-4" />
          <span className="progressive-blur-layer progressive-blur-layer--top-3" />
          <span className="progressive-blur-layer progressive-blur-layer--top-2" />
          <span className="progressive-blur-layer progressive-blur-layer--top-1" />
          <span className="progressive-blur-nav-veil progressive-blur-nav-veil--cobalt" />
          <span className="progressive-blur-nav-veil progressive-blur-nav-veil--light" />
        </div>

        <div className="relative z-10 mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo + Flat Uppercase Navigation */}
        <div className="flex items-center gap-9 lg:gap-11">
          <Link
            to="/"
            className="flex items-center select-none focus-visible:rounded-sm"
            aria-label="Ujrat home"
          >
            <UjratLogo size={22} showText forceDark={overHero} />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
            {navLinks.map((link) => {
              const isActive = samePath(activePath) === samePath(link.href);
              return link.href.startsWith('#') ? (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleAnchorOrRoute(e, link.href)}
                  className={`text-[12.5px] font-medium transition-colors ${
                    overHero
                      ? 'text-white/86 hover:text-white'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {link.name}
                </a>
              ) : (
                <Link
                  key={link.name}
                  to={link.href}
                  className={`text-[12.5px] font-medium transition-colors ${
                    overHero
                      ? 'text-white/86 hover:text-white'
                      : isActive
                        ? 'text-primary font-semibold'
                        : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Rectangular Login & Get Started Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {hasSession ? (
            <button
              type="button"
              onClick={() => void navigate('/dashboard')}
              className={`h-9 rounded-[3px] px-4 text-[12px] font-medium transition-colors cursor-pointer ${
                overHero
                  ? 'bg-white text-[#111827] hover:bg-[#EDF2FF]'
                  : 'bg-primary text-white hover:bg-[#1135B8]'
              }`}
            >
              Go to Dashboard
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className={`inline-flex h-9 items-center rounded-[3px] px-2.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                  overHero
                    ? 'text-white/85 hover:text-white'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Login
              </Link>
              <button
                type="button"
                onClick={() => void navigate('/signup')}
                className={`h-9 rounded-[3px] px-4.5 text-[12px] font-medium transition-colors cursor-pointer ${
                  overHero
                    ? 'bg-white text-[#111827] hover:bg-[#EDF2FF]'
                    : 'bg-primary text-white hover:bg-[#1135B8]'
                }`}
              >
                Get Started
              </button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className={`h-9 w-9 inline-flex items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
              overHero
                ? 'border-white/30 bg-white/10 text-white hover:bg-white/18'
                : 'border-border bg-white text-foreground hover:bg-surface'
            }`}
          >
            {mobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
          </button>
        </div>
      </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-40 md:hidden flex flex-col">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-16 bg-overlay/50 backdrop-blur-[2px] animate-fade-in cursor-default"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className={`relative z-10 border-b px-5 py-5 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-lg animate-slide-down ${
              overHero
                ? 'border-white/15 bg-[#123ECF]/95 backdrop-blur-md text-white'
                : 'border-border bg-white/95 backdrop-blur-md text-foreground'
            }`}
          >
          <nav className="flex flex-col space-y-2.5 text-[13px] font-medium">
            {navLinks.map((link) =>
              link.href.startsWith('#') ? (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleAnchorOrRoute(e, link.href)}
                  className={`py-2 px-3 rounded-[4px] transition-colors ${
                    overHero ? 'text-white/90 hover:bg-white/10' : 'text-foreground hover:bg-surface'
                  }`}
                >
                  {link.name}
                </a>
              ) : (
                <Link
                  key={link.name}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-2 px-3 rounded-[4px] transition-colors ${
                    overHero
                      ? 'text-white/90 hover:bg-white/10'
                      : samePath(activePath) === samePath(link.href)
                        ? 'bg-primary-subtle text-primary font-semibold'
                        : 'text-foreground hover:bg-surface'
                  }`}
                >
                  {link.name}
                </Link>
              )
            )}
          </nav>

          <div
            className={`pt-3 border-t flex flex-col gap-2.5 ${
              overHero ? 'border-white/15' : 'border-border'
            }`}
          >
            {hasSession ? (
              <Button
                variant={overHero ? 'outline' : 'primary'}
                size="md"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void navigate('/dashboard');
                }}
                className="w-full rounded-[4px] text-xs font-semibold"
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void navigate('/login');
                  }}
                  className={`h-10 w-full rounded-[4px] border text-[12.5px] font-medium cursor-pointer ${
                    overHero
                      ? 'border-white/35 bg-transparent text-white'
                      : 'border-border bg-white text-foreground'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void navigate('/signup');
                  }}
                  className={`h-10 w-full rounded-[4px] text-[12.5px] font-semibold cursor-pointer ${
                    overHero ? 'bg-white text-[#111827]' : 'bg-primary text-white'
                  }`}
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
        </div>
      )}

      {/* Bottom viewport progressive blur veil (mirrors top navbar progressive blur) */}
      <div
        aria-hidden="true"
        data-at-top={overHero ? 'true' : 'false'}
        className="progressive-blur-viewport-bottom no-print"
      >
        <span className="progressive-blur-layer progressive-blur-layer--bottom-3" />
        <span className="progressive-blur-layer progressive-blur-layer--bottom-2" />
        <span className="progressive-blur-layer progressive-blur-layer--bottom-1" />
        <span className="progressive-blur-bottom-veil" />
      </div>
    </>
  );
};

export const PublicFooter: React.FC<{ tagline: string; variant: 'landing' | 'public' }> = ({
  tagline,
  variant,
}) => (
  <footer className="overflow-hidden">
    <div className="footer-cobalt-band pt-16 sm:pt-20">
      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-medium text-white/95">
          Ready when you are
        </span>
        <h2 className="font-editorial mt-5 mb-0 text-[36px] sm:text-[48px] leading-[1.03] tracking-[-0.035em] text-white">
          Make client work feel lighter.
        </h2>
        <p className="mx-auto mt-3.5 mb-0 max-w-lg text-[13.5px] sm:text-[14px] leading-[1.6] text-white/84">
          Set up your workspace for proposals, GST invoices, and direct UPI records—free forever.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            to="/signup"
            className="inline-flex h-10 items-center justify-center rounded-[3px] bg-white px-5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#EDF2FF] transition-colors"
          >
            Get Started Free
          </Link>
          <Link
            to="/login"
            className="inline-flex h-10 items-center justify-center rounded-[3px] border border-white/35 bg-transparent px-5 text-[12.5px] font-medium text-white hover:bg-white/10 transition-colors"
          >
            Login
          </Link>
        </div>
      </div>

      {/* Rolling Sunlit Meadow Horizon bridging cobalt CTA into deep meadow footer */}
      <div className="relative -mt-6 sm:-mt-8 pt-10 sm:pt-14">
        <img
          src="/landing-meadow.webp"
          alt=""
          aria-hidden="true"
          width={1440}
          height={480}
          loading="lazy"
          decoding="async"
          className="meadow-top-fade pointer-events-none block h-[210px] sm:h-[295px] w-full object-cover object-bottom select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0E2F09] to-transparent"
        />
      </div>
    </div>

    <div className="footer-meadow-dark pt-8 pb-16 text-[13.5px] text-white/88">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Brand & Direct Support */}
          <div className="lg:col-span-4 space-y-4">
            <UjratLogo size={25} showText forceDark />
            <p className="text-[13.5px] text-white/85 leading-[1.6] max-w-sm m-0">{tagline}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="mailto:contact@ninety5.in"
                className="text-[12.5px] font-medium text-[#A7F3D0] hover:text-white transition-colors"
              >
                contact@ninety5.in
              </a>
            </div>
          </div>

          {/* 4 Balanced, High-Visibility Link Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
            <div>
              <h3 className="font-semibold text-[#A7F3D0] text-[12px] mb-3.5">
                Platform
              </h3>
              <ul className="space-y-2.5 text-[13.5px] p-0 list-none m-0">
                <li>
                  <Link to="/features/" className="text-white/85 hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link to="/use-cases/" className="text-white/85 hover:text-white transition-colors">
                    Use Cases
                  </Link>
                </li>
                <li>
                  <Link to="/pricing/" className="text-white/85 hover:text-white transition-colors">
                    Pricing (₹0)
                  </Link>
                </li>
                <li>
                  <Link to="/contracts/" className="text-white/85 hover:text-white transition-colors">
                    E-Contracts
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#A7F3D0] text-[12px] mb-3.5">
                Tax &amp; Payments
              </h3>
              <ul className="space-y-2.5 text-[13.5px] p-0 list-none m-0">
                <li>
                  <Link to="/gst/" className="text-white/85 hover:text-white transition-colors">
                    Indian GST Engine
                  </Link>
                </li>
                <li>
                  <Link to="/upi/" className="text-white/85 hover:text-white transition-colors">
                    Direct UPI QR
                  </Link>
                </li>
                <li>
                  <Link to="/gst/" className="text-white/85 hover:text-white transition-colors">
                    CGST, SGST &amp; IGST
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#A7F3D0] text-[12px] mb-3.5">
                Resources
              </h3>
              <ul className="space-y-2.5 text-[13.5px] p-0 list-none m-0">
                <li>
                  <Link to="/docs/" className="text-white/85 hover:text-white transition-colors">
                    Documentation
                  </Link>
                </li>
                <li>
                  <Link to="/faq/" className="text-white/85 hover:text-white transition-colors">
                    FAQs
                  </Link>
                </li>
                <li>
                  <Link to="/status/" className="text-white/85 hover:text-white transition-colors">
                    System Status
                  </Link>
                </li>
                <li>
                  <Link to="/contact/" className="text-white/85 hover:text-white transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#A7F3D0] text-[12px] mb-3.5">
                Account &amp; Legal
              </h3>
              <ul className="space-y-2.5 text-[13.5px] p-0 list-none m-0">
                <li>
                  <Link to="/login" className="text-white/85 hover:text-white transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link
                    to="/signup"
                    className="text-white font-semibold hover:text-[#A7F3D0] transition-colors"
                  >
                    Create Free Workspace
                  </Link>
                </li>
                <li>
                  <Link to="/privacy/" className="text-white/85 hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms/" className="text-white/85 hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/security/" className="text-white/85 hover:text-white transition-colors">
                    Security Rules
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Visible Factual Highlights & Direct Action Strip */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-white/15 bg-white/5 px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-white/90">
            <span>0% Gateway Commission</span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span>SAC 998314 &amp; GSTR-1 CSV</span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span>Zero-Auth Client Portals</span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span>Row-Level Security</span>
          </div>
          <Link
            to="/signup"
            className="inline-flex items-center gap-1.5 rounded-[3px] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#111827] hover:bg-[#EDF2FF] transition-colors"
          >
            Start Free →
          </Link>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5 text-[11.5px] text-white/68">
          <span>© {new Date().getFullYear()} Ujrat · Built for independent professionals in India</span>
          <span className="font-mono">{variant === 'landing' ? 'INR · CGST/SGST · IGST · UPI' : 'ujrat.ninety5.in'}</span>
        </div>
      </div>
    </div>
  </footer>
);

export default UniversalNavbar;
