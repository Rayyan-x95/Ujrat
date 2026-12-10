import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useHasStoredSession } from '@/shared/hooks/useHasStoredSession';
import {
  JSONLD,
  getFAQSchema,
  getOrganizationSchema,
  getSoftwareApplicationSchema,
  getWebsiteSchema,
} from '@/shared/ui/JSONLD';
import { SEOMeta } from '@/shared/ui/SEOMeta';
import { UniversalNavbar, PublicFooter } from '@/shared/ui/UniversalNavbar';
import { HeroShowcase } from '../components/HeroShowcase';
import { UseCasesSection } from '../components/sections/UseCasesSection';
import { PortalStorySection } from '../components/sections/PortalStorySection';
import { GstStorySection } from '../components/sections/GstStorySection';
import { PricingSection } from '../components/sections/PricingSection';
import { FaqSection } from '../components/sections/FaqSection';
import { LANDING_FAQS } from './landingFaqs';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const hasSession = useHasStoredSession();
  const startPath = hasSession ? '/dashboard' : '/signup';

  return (
    <div className="ujrat-landing-page min-h-screen overflow-x-clip bg-white text-[#111827] selection:bg-primary-muted">
      <SEOMeta
        title="Free Freelance Invoicing, GST & UPI Payments"
        description="Manage freelance clients, proposals, contracts and GST invoices in one workspace. Share a client portal and collect payments through direct UPI."
        canonicalPath="/"
        ogImageAlt="Ujrat freelance workspace and GST invoice preview"
      />
      <JSONLD
        schema={[
          getOrganizationSchema(),
          getWebsiteSchema(),
          getSoftwareApplicationSchema(),
          getFAQSchema(LANDING_FAQS),
        ]}
        id="ujrat-landing-jsonld"
      />

      <UniversalNavbar activePath="/" />

      <main>
        <HeroShowcase
          hasSession={hasSession}
          onPrimaryCta={() => void navigate(startPath)}
        />

        <UseCasesSection />
        <PortalStorySection />
        <GstStorySection />
        <PricingSection hasSession={hasSession} startPath={startPath} />
        <FaqSection />
      </main>

      <PublicFooter
        variant="landing"
        tagline="Clients, projects, GST invoices and direct UPI payments in one workspace for independent professionals in India."
      />
    </div>
  );
};

export default LandingPage;
