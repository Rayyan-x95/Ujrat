# 🚀 Ujrat

> **From first client contact to final payment — one workflow, zero chaos.**

<p align="center">
  <img src="./frontend/public/og-image.png" alt="Ujrat Banner" width="100%" />
</p>

<p align="center">
  <strong>The modern workflow platform for freelancers.</strong><br>
  For Indian freelancers — proposals, GST invoices, contracts, and direct zero-fee UPI payments.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-6.x-3178C6?style=flat-square&logo=typescript" />
  <img src="https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite" />
  <img src="https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=flat-square&logo=supabase" />
  <img src="https://img.shields.io/badge/TailwindCSS-4.x-06B6D4?style=flat-square&logo=tailwindcss" />
</p>

---

## Why Ujrat?

Freelancers don't need another CRM.

They don't need another project management tool.

They don't need another invoicing app.

They need **one workflow**.

Most freelancers today manage their business using:

* WhatsApp
* Google Docs
* Google Drive
* Excel
* Notion
* PDF generators
* Payment apps

Nothing connects.

Everything gets duplicated.

Clients get confused.

Payments get delayed.

Ujrat brings everything together into one seamless workflow.

```
Client
   ↓
Project (Lead)
   ↓
Proposal
   ↓
Approved
   ↓
Contract Signed
   ↓
Advance Paid
   ↓
In Progress (Work)
   ↓
Delivered
   ↓
Invoice Sent
   ↓
Paid
   ↓
Completed
   ↓
Archived
```

---

# ✨ Features

## 👥 Client Management

* Client CRM
* Project history
* Notes
* Contact information
* Search & filtering

---

## 📂 Projects

* Workflow status tracking (lead to archived)
* Timeline and budget
* Milestones and deliverables
* Project notes
* Activity history

---

## 📝 Client Briefs

Generate a secure shareable link.

Clients submit

* Requirements
* Goals
* Budget
* Deadline
* References
* Attachments

---

## 📄 Proposals

Create beautiful proposals with

* Scope
* Deliverables
* Pricing
* Timeline
* Revision policy
* Terms

Supports

* Public links
* PDF export
* Approval workflow

---

## ✍️ Contracts

* Editable templates
* Digital acceptance
* PDF export
* Secure storage

---

## 🧾 GST Invoices

Generate professional invoices with

* GST
* CGST
* SGST
* IGST
* HSN / SAC codes
* Discounts
* Notes
* Invoice version history

PDF export included.

---

## 💳 Payments

Designed for India.

Supports

* UPI Intent Links
* Dynamic UPI QR Codes
* Google Pay
* PhonePe
* Paytm
* BHIM
* Payment proof upload from the client portal
* Partial payments and manual verification
* Card payments via Stripe Checkout (optional; off by default, requires API keys)

---

## 📁 Deliverables

Upload

* Images
* ZIP
* PDFs
* Videos
* Source Files

Clients receive a secure download portal.

---

## 🌐 Client Portal

Every project includes a dedicated client portal accessed through an expiring, zero-login secure link.

Clients can

* View proposal
* View contract
* Track progress
* Download deliverables
* View invoices
* Make UPI payments and upload payment proof

---

## 🔔 Notifications

* Invoice delivery emails with the secure portal link (via Resend; optional)
* Portal status reflects invoice views and payment verification
* Activity log records changes across projects, invoices and payments

---

# 🏗 Tech Stack

## Frontend (`frontend/`)

* React 19 + TypeScript 6
* Vite 8 + Tailwind CSS 4
* React Router 7
* TanStack Query v5
* Zod
* Custom shared UI primitives (`frontend/src/shared/ui`) + lightweight stores

---

## Backend (`backend/supabase/`)

* **Supabase Infrastructure**:
  * PostgreSQL & Row-Level Security (RLS)
  * Timestamped database migrations & baseline
  * `SECURITY DEFINER` RPCs with workspace checks (including zero-auth portal RPCs)
  * Deno Edge Functions (invoice email, signed URLs, proof upload, payment webhooks, opt-in Stripe checkout, analytics)
  * Storage bucket policies

---

## Infrastructure

* Cloudflare Pages (Frontend SPA Hosting & Strict CSP)
* Supabase Cloud (Database, Auth, Storage, Edge Functions)
* GitHub Actions (CI, deploy, weekly SEO submission)
* Resend (transactional email, optional)
* Sentry & PostHog (error/analytics telemetry, optional)

---

# 📁 Project Structure (Monorepo Workspaces)

```
ujrat/
├── frontend/                     # React 19 SPA (@ujrat/frontend)
│   ├── public/                   # Static assets, sitemap, manifest, _headers (CSP), _redirects
│   ├── src/
│   │   ├── app/                  # Router, layouts, providers, config, styles
│   │   ├── features/             # Feature modules (auth, dashboard, workspace, clients,
│   │   │                         # projects, briefs, proposals, contracts, invoices,
│   │   │                         # payments, portal, deliverables, settings, landing, public)
│   │   ├── shared/               # UI components, hooks, utils, validation
│   │   ├── __tests__/            # Centralized Vitest test suite
│   │   └── main.tsx              # Application bootstrap
│   ├── vite.config.ts
│   └── package.json
│
├── backend/                      # Supabase infra (migrations, edge functions, validators, k6)
│   ├── supabase/                 # Migrations & Deno Edge Functions
│   ├── scripts/                  # Migration, security & DB type validators
│   └── k6/                       # Load tests
│
├── packages/
│   └── shared-types/             # Shared database types (@ujrat/shared-types)
│
├── scripts/                      # Prerender, SEO submission, E2E server
├── docs/                         # Architecture, operations, ADRs, launch assets
├── e2e/                          # Playwright end-to-end test suite
└── package.json                  # Root workspace orchestrator
```

---

# 🗄 Database

Core tables

```
profiles

workspaces

workspace_settings

clients

projects

project_briefs

proposals

proposal_sections

contracts

contract_signatures

invoices

invoice_items

invoice_versions

payments

payment_attempts

payment_verifications

deliverables

file_uploads

activity_logs

analytics_events

tds_certificates

user_feedback
```

Every table uses

* UUID
* Foreign Keys
* Indexes
* Row Level Security
* Audit timestamps and soft deletes where applicable

---

# 🔐 Security

Security is a first-class feature.

Implemented using

* Supabase Auth
* Row Level Security on every table
* `SECURITY DEFINER` RPCs with workspace authorization checks
* Zero-auth client portal tokens (hashed, expiring, rotatable)
* Constant-time HMAC verification on payment webhooks
* Edge-function rate limits (per identity and per IP)
* Strict Content-Security-Policy and cache headers in `frontend/public/_headers`
* Input validation, environment variables, activity logs

Every user only has access to their own workspace.

---

# 🎨 Design Philosophy

Ujrat is designed around one principle.

> **Software should disappear into the workflow.**

Inspired by

* Linear
* Stripe
* Notion
* Vercel

Built with

* Minimal interfaces
* Strong typography
* Spacious layouts
* Fast interactions
* Accessible components

---

# 🚦 Workflow Engine

Every project follows a predictable lifecycle.

```
Lead

↓

Proposal

↓

Approved

↓

Contract Signed

↓

Advance Paid

↓

In Progress

↓

Delivered

↓

Invoice Sent

↓

Paid

↓

Completed

↓

Archived
```

This workflow is the foundation of the platform.

---

# 🚀 Internal Setup

## Source Access

This repository is private, proprietary, and closed-source. Authorized team members clone from the private internal remote configured for this organization.

---

## Install

```bash
npm install
```

---

## Environment Variables

Copy `.env.example` to `.env`. Only `VITE_*` values are exposed to the browser — never put server secrets there.

```env
# Supabase Configuration (Required)
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Optional frontend keys
# VITE_CAPTCHA_SITE_KEY=
# VITE_SENTRY_DSN=
# VITE_POSTHOG_KEY=
# VITE_POSTHOG_HOST=https://us.i.posthog.com
# VITE_STRIPE_ENABLED=false
```

Server-side secrets (Stripe, payment webhook, Resend email, CORS allow-list, Turnstile) are set on Supabase with `npx supabase secrets set KEY=...` and via `backend/supabase/config.toml` for Auth settings. See `.env.example` and `docs/OPERATIONS_RUNBOOK.md` for the full list.

---

## Development

```bash
# Start Vite frontend dev server (http://localhost:5173)
npm run dev
```

---

## Testing & Verification

```bash
# Run frontend Vitest suite
npm test

# TypeScript typecheck across monorepo project references
npm run typecheck

# Deno typecheck edge functions
npm run typecheck:edge

# Run linter
npm run lint

# Validate migrations, security invariants and DB type surface
npm run validate:migrations
npm run validate:security
npm run check:db-types
```

End-to-end tests (`npm run test:e2e`) build the production bundle and need real Supabase credentials in `.env` plus a seeded test user, so they are run against staging rather than in plain CI.

---

## Build

```bash
npm run build
```

`npm run build` compiles the SPA and prerenders the public marketing routes into `frontend/dist`.

---

## Deploy

Pushes to `master` run CI and deploy the built SPA to Cloudflare Pages via GitHub Actions. Database migrations and Deno edge functions are deployed to Supabase from `backend/` with the Supabase CLI (or the `supabase-functions` workflow).

---

# 📚 Comprehensive Documentation Portal

Detailed technical specifications, architecture records, schema definitions, and design guidelines:

* 🏛️ **[System Architecture](docs/ARCHITECTURE.md)**: Feature layering, state machines, and multi-tenant security model.
* 🛠️ **[Developer Onboarding Guide](docs/DEVELOPMENT_GUIDE.md)**: Local setup, environment configuration, scripts, and deployment.
* 🧰 **[Operations Runbook](docs/OPERATIONS_RUNBOOK.md)**: Secret rotation, email pipeline, rate limits, and production checks.
* 🎨 **[UX & Design System Guidelines](docs/UX_DESIGN_SYSTEM.md)**: Design tokens, typography hierarchy, and accessibility.
* 🐳 **[Docker Self-Hosting](docs/DOCKER.md)**: Container build and compose setup for the SPA.
* ↩️ **[Rollback Strategy](docs/ROLLBACK_STRATEGY.md)**: Recovery procedures for deploys, migrations, and secrets.
* 🏛️ **[Documentation Index & ADRs](docs/INDEX.md)**: Architecture decision records and the full docs map.

---

# 🧑‍💻 Development

This repository is private and maintained by the Ujrat team; it is not open to external contributions or public pull requests.

Internal engineering standards:

* Follow the existing architecture.
* Keep components reusable.
* Maintain TypeScript strictness.
* Write meaningful commit messages.
* Update documentation when required.

---

# 📜 Proprietary Notice

Proprietary and confidential. Copyright © 2026 Ujrat (ninety5.in). All rights reserved. This software is closed-source; no license is granted to use, copy, modify, publish, distribute, sublicense, or self-host any part of this codebase.

---

# ❤️ Built For Freelancers

Ujrat isn't trying to become another bloated business suite.

It's built around a simple idea:

> **Freelancers should spend less time managing work and more time doing it.**

If Ujrat saves even one hour of administrative work each week, it's doing exactly what it was designed to do.

---

<p align="center">
  <strong>Ujrat</strong><br>
  <em>Built by a freelancer. Designed for freelancers.</em>
</p>
