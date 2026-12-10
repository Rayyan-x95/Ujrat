# 📚 Ujrat Engineering & Product Documentation Index

Welcome to the comprehensive documentation portal for **Ujrat** — India's zero-fee freelance operating system.

---

## 📑 Core Documentation Directory

| Document | Description | Target Audience |
| :--- | :--- | :--- |
| **[Architecture Documentation](ARCHITECTURE.md)** | Modular monolith, clean DDD layering, state machines, and multi-tenant security boundary. | Software Engineers, Architects |
| **[UX & Design System Guidelines](UX_DESIGN_SYSTEM.md)** | Design tokens, HSL palette, typography hierarchy, WCAG 2.1 AA, and Day-0 onboarding. | UI/UX Designers, Frontend Devs |
| **[Developer Onboarding Guide](DEVELOPMENT_GUIDE.md)** | Getting started, environment variables, local scripts, and Cloudflare Pages deployment. | Internal Engineering, DevOps |
| **[Operations Runbook](OPERATIONS_RUNBOOK.md)** | Incident response, monitoring, database backups, and health checks. | DevOps, SRE |
| **[Migration Rollback Strategy](ROLLBACK_STRATEGY.md)** | Rollback policy, DOWN-block templates, and the production rollback checklist. | DevOps, DBA |

---

## 🏛️ Architecture Decision Records (ADRs)

* **[ADR 0001: Multi-Tenant Workspace Isolation and RLS](adr/0001-multi-tenant-isolation-and-rls.md)**
* **[ADR 0002: Zero-Fee Direct UPI Payment Integration and Native GST Engine](adr/0002-zero-fee-upi-and-gst-tax-engine.md)**
* **[ADR 0003: Modular Feature-Driven Architecture and Layer Isolation](adr/0003-modular-feature-architecture.md)**
* **[ADR 0004: Minimalist UI, Truthful Data Representation, and Day-0 Onboarding](adr/0004-minimal-ui-and-day-0-onboarding.md)**

---

## ⚡ Quick Commands Cheatsheet

```bash
# Start Development Server(s)
npm run dev          # Frontend SPA (http://localhost:5173)

# Run Vitest Suite (45 test files, 380 tests)
npm test             # Vitest test suite

# TypeScript Project Reference Type Check
npm run typecheck

# Lint Codebase
npm run lint

# Production Build
npm run build
```
