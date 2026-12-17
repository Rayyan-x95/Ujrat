export type PlanId = 'free' | 'solo' | 'pro';

export interface PlanTier {
  id: PlanId;
  name: string;
  priceLabel: string;
  periodLabel: string;
  blurb: string;
  features: string[];
  ctaLabel: string;
  ctaHref?: string;
  comingSoon?: boolean;
}

// Display-only for now: every tier is free while Ujrat is in beta.
// No payment wall and no feature gating — paid plans land later,
// only if users arrive and the tiers earn their keep.
export const PLAN_TIERS: PlanTier[] = [
  {
    id: 'free',
    name: 'Free',
    priceLabel: '₹0',
    periodLabel: 'Free Forever',
    blurb: 'The full workspace for freelancers invoicing Indian clients.',
    features: [
      'Unlimited Clients & Projects — No limits or quotas',
      'Indian GST Invoicing Engine — CGST, SGST, IGST & SAC 998314',
      '0% Commission Direct UPI Payouts — Keep 100% of your earnings',
      'Digital Contracts with Audit Trail — Signed acceptance record',
      'Invoice-Gated Deliverable Vault — File lock until payment clears',
    ],
    ctaLabel: 'Create Free Workspace',
    ctaHref: '/signup',
  },
  {
    id: 'solo',
    name: 'Solo',
    priceLabel: 'Free during beta',
    periodLabel: 'Paid plans later, only if useful',
    blurb: 'For full-time solo freelancers who invoice every month.',
    features: [
      'Everything in Free',
      'Early access to V2 features',
      'Founding-user perks for early signups',
      'Planned: custom invoice branding',
    ],
    ctaLabel: 'Coming Soon',
    comingSoon: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    priceLabel: 'Free during beta',
    periodLabel: 'Paid plans later, only if useful',
    blurb: 'For teams and small agencies sharing one workspace.',
    features: [
      'Everything in Solo',
      'Planned: team seats & roles',
      'Planned: approval workflows',
      'Planned: shared client pipeline',
    ],
    ctaLabel: 'Coming Soon',
    comingSoon: true,
  },
];
