import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useHasStoredSession } from '@/shared/hooks/useHasStoredSession';
import { Button } from './Button';
import { UjratLogo } from './UjratLogo';
import { Menu, X, ArrowRight } from 'lucide-react';

interface UniversalNavbarProps {
  activePath?: string;
}

export const UniversalNavbar: React.FC<UniversalNavbarProps> = ({ activePath = '' }) => {
  const navigate = useNavigate();
  const hasSession = useHasStoredSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Features', href: '/features' },
    { name: 'Pricing', href: '/pricing' },
    { name: 'GST Engine', href: '/gst' },
    { name: '0% UPI', href: '/upi' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-xl transition">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        
        {/* Left: Brand Logo & Typography Lockup */}
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 group select-none">
            <img
              src="/favicon.svg"
              alt=""
              aria-hidden="true"
              width={32}
              height={32}
              className="h-8 w-8 object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"
              draggable={false}
              decoding="async"
            />
            <span className="font-bold text-lg font-display tracking-tight text-foreground">
              Ujrat
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-muted-foreground">
            {navLinks.map((link) => {
              const isActive = activePath === link.href;
              return (
                <Link
                  key={link.name}
                  to={link.href}
                  className={`relative py-1 transition-colors hover:text-foreground ${
                    isActive ? 'text-foreground font-bold' : ''
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-primary" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Auth / Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {hasSession ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="text-xs font-semibold shadow-sm flex items-center gap-1.5 rounded-full px-4"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/login')}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground rounded-full px-4"
              >
                Sign In
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/signup')}
                className="text-xs font-semibold shadow-sm rounded-full px-4"
              >
                Start Free Workspace
              </Button>
            </>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg border border-border bg-card text-foreground hover:bg-surface transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-background/95 backdrop-blur-xl px-6 py-5 space-y-4 animate-slide-down">
          <nav className="flex flex-col space-y-3 text-sm font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`py-2 px-3 rounded-lg hover:bg-surface transition-colors flex items-center justify-between ${
                  activePath === link.href ? 'text-primary font-bold bg-primary/5' : 'text-foreground'
                }`}
              >
                <span>{link.name}</span>
              </Link>
            ))}
          </nav>

          <div className="pt-3 border-t border-border/60 flex flex-col gap-2.5">
            {hasSession ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/dashboard');
                }}
                className="w-full text-xs font-semibold"
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="w-full text-xs font-semibold"
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/signup');
                  }}
                  className="w-full text-xs font-semibold"
                >
                  Start Free Workspace
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export const PublicFooter: React.FC<{ tagline: string; variant: 'landing' | 'public' }> = ({ tagline, variant }) => (
  <footer className="border-t border-border-subtle bg-card py-12 text-small text-muted-foreground">
    <div className="mx-auto max-w-7xl px-6 grid grid-cols-2 md:grid-cols-5 gap-8">
      <div className="col-span-2 space-y-4">
        <UjratLogo size={38} showText={true} />
        <p className="text-small text-muted-foreground leading-relaxed max-w-xs">{tagline}</p>
        <p className="text-[11px] text-muted-foreground">
          © {new Date().getFullYear()} Ujrat. All rights reserved.
        </p>
      </div>
      <div>
        <h3 className="font-semibold text-foreground text-small mb-4">Product</h3>
        <ul className="space-y-2.5">
          <li><Link to="/features" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Features</Link></li>
          <li><Link to="/pricing" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Pricing</Link></li>
          {variant === 'public' && (
            <li><Link to="/signup" className="hover:text-foreground hover:underline underline-offset-4 transition-colors font-medium text-primary">Start Free</Link></li>
          )}
          <li><Link to="/gst" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">GST Engine</Link></li>
          <li><Link to="/upi" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">UPI Payouts</Link></li>
          {variant === 'public' && (
            <li><Link to="/contracts" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">E-Contracts</Link></li>
          )}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-foreground text-small mb-4">Resources</h3>
        <ul className="space-y-2.5">
          <li><Link to="/docs" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Documentation</Link></li>
          <li><Link to="/faq" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">FAQs</Link></li>
          <li><Link to="/status" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Status</Link></li>
          {variant === 'public' && (
            <li><Link to="/contact" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Contact</Link></li>
          )}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold text-foreground text-small mb-4">Legal</h3>
        <ul className="space-y-2.5">
          <li><Link to="/privacy" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Privacy Policy</Link></li>
          <li><Link to="/terms" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Terms of Service</Link></li>
          <li><Link to="/security" className="hover:text-foreground hover:underline underline-offset-4 transition-colors">Security Rules</Link></li>
        </ul>
      </div>
    </div>
  </footer>
);

export default UniversalNavbar;
