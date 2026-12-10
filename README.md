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

* Kanban workflow
* Status tracking
* Milestones
* Deliverables
* Timeline
* Project notes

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
* HSN Codes
* Discounts
* Notes

PDF Export included.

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
* Card payments via Stripe Checkout (optional; requires API keys)

Future support

* Razorpay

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

Every project includes a dedicated client portal.

Clients can

* View proposal
* View contract
* Track progress
* Download deliverables
* View invoices
* Make payments

---

## 🔔 Notifications

Automatic emails for

* Proposal sent
* Proposal approved
* Contract signed
* Invoice generated
* Payment reminder
* Payment received
* Project delivered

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
  * Deno Edge Functions (payment webhooks, signed URLs, opt-in Stripe checkout)
  * Storage bucket policies

---

## Infrastructure

* Cloudflare Pages (Frontend SPA Hosting & Strict CSP)
* Supabase Storage & Database

---

# 📁 Project Structure (Monorepo Workspaces)

```
ujrat/
├── frontend/                     # React 19 SPA (@ujrat/frontend)
│   ├── public/                   # Static assets, sitemap, manifest
│   ├── src/
│   │   ├── app/                  # Router, layouts, providers, config, styles
│   │   ├── features/             # Feature DDD modules (auth, clients, projects,
│   │   │                         # briefs, proposals, contracts, invoices,
│   │   │                         # payments, portal, deliverables, settings)
│   │   ├── shared/               # UI components, hooks, utils, validation
│   │   ├── __tests__/            # Centralized Vitest test harness (43 suites)
│   │   └── main.tsx              # Application bootstrap
│   ├── vite.config.ts
│   └── package.json
│
├── backend/                      # Supabase infra (migrations, edge functions, validators, k6)
│   ├── supabase/                 # Migrations & Deno Edge Functions
│   ├── scripts/                  # Migration & security validators
│   └── k6/                       # Load tests
│
├── packages/
│   └── shared-types/             # Shared database types (@ujrat/shared-types)
│
├── e2e/                          # Playwright end-to-end test suite
└── package.json                  # Root workspace orchestrator
```

---

# 🗄 Database

Core tables

```
profiles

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

payments

deliverables

notifications

activity_logs
```

Every table uses

* UUID
* Foreign Keys
* Indexes
* Row Level Security
* Audit timestamps

---

# 🔐 Security

Security is a first-class feature.

Implemented using

* Supabase Auth
* Row Level Security
* Secure Storage Policies
* Input Validation
* Environment Variables
* Workspace Isolation
* Activity Logs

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
* Dark mode first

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

Create a `.env` file in the root of the project with the following keys:

```env
# Supabase Configuration (Required)
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Cloudflare Turnstile site key (Optional; CAPTCHA skipped when unset)
# VITE_CAPTCHA_SITE_KEY=

# Email is not wired up: no send-email function exists, so no transport
# secrets are needed. See docs/OPERATIONS_RUNBOOK.md before adding any.
```

---

## Development

```bash
# Start Vite frontend dev server (http://localhost:5173)
npm run dev
```

---

## Testing & Verification

```bash
# Run frontend Vitest suite (43 suites, 328 tests)
npm test

# TypeScript typecheck across monorepo project references
npm run typecheck

# Run linter
npm run lint
```

---

## Build

```bash
npm run build
```

---

# 📚 Comprehensive Documentation Portal

Detailed technical specifications, architecture records, schema definitions, and design guidelines:

* 🏛️ **[System Architecture](docs/ARCHITECTURE.md)**: Clean DDD layering, state machines, and multi-tenant security model.
* 🗄️ **[API & Database Schema](docs/API_AND_DATABASE_SCHEMA.md)**: PostgreSQL schemas, Row-Level Security policies, and RPC procedures.
* 🇮🇳 **[Indian GST & UPI Payments Guide](docs/TAX_AND_PAYMENTS_GUIDE.md)**: Interstate/Intrastate GST rules, TDS rates, and NPCI UPI deep links.
* 🎨 **[UX & Design System Guidelines](docs/UX_DESIGN_SYSTEM.md)**: Design tokens, typography hierarchy, WCAG 2.1 AA, and Day-0 onboarding.
* 🛡️ **[Testing & Security Infrastructure](docs/TESTING_AND_SECURITY.md)**: Zero-trust authentication, RLS boundary, and 43-suite Vitest test harness.
* 🛠️ **[Developer Onboarding Guide](docs/DEVELOPMENT_GUIDE.md)**: Local setup, environment configuration, scripts, and deployment.
* 🏛️ **[Architecture Decision Records (ADRs)](docs/INDEX.md#architecture-decision-records-adrs)**: Key architectural choices documented.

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
