# SonarQube Scan Report — Ujrat

- **Date:** 2026-12-09
- **Server:** SonarQube Community Build 26.12.0.136340 (local, http://localhost:9000)
- **Dashboard:** http://localhost:9000/dashboard?id=ujrat
- **Project key:** `ujrat`
- **Analysis task:** `b991b352-7b6a-4d14-98d6-7092a562ebc7` (CE status: SUCCESS)
- **Quality Gate:** OK — note: the default gate evaluates *new* code, and no coverage was imported, so do not read this as "coverage passed".

## Headline metrics

| Metric | Value |
| --- | --- |
| Lines of code (NCLOC) | 22,772 |
| Files indexed / analyzed (TS/JS) | 201 / 143 |
| Bugs | 102 |
| Vulnerabilities | 2 |
| Code smells | 39 |
| Open issues | 143 |
| Reliability rating | D |
| Security rating | D |
| Security hotspots | 0 |
| Duplicated lines | 1.6% |
| Technical debt (sqale_index) | 237 min |
| Coverage | 0.0% — **not imported** (no coverage report generated; see Skipped) |

Ratings: 1.0 = A, 4.0 = D.

## Issues by severity

| Severity | Count |
| --- | --- |
| BLOCKER | 0 |
| CRITICAL | 2 |
| MAJOR | 119 |
| MINOR | 22 |
| INFO | 0 |

## Issues by type

| Type | Count |
| --- | --- |
| BUG | 102 |
| CODE_SMELL | 39 |
| VULNERABILITY | 2 |

## Top rules

| Rule | Count | Meaning |
| --- | --- | --- |
| `typescript:S9383` | 101 | Promises should not be left unhandled (BUG/MAJOR) — mostly fire-and-forget calls (e.g. `mutate()`) in hooks; fix with `void` or a `.catch` where unintentional |
| `typescript:S7773` | 21 | Prefer `Number.`/`String.` static methods over globals (CODE_SMELL/MINOR) |
| `typescript:S6848` | 8 | Non-interactive DOM elements should not have an interactive handler (CODE_SMELL/MAJOR) |
| `typescript:S8786` | 7 | Regexes should not cause non-linear backtracking (CODE_SMELL/MAJOR) |
| `typescript:S6853` | 2 | Screen readers should not have focusable content hidden from them |
| `typescript:S6852` | 1 | (see dashboard) |

## Critical issues & vulnerabilities (all)

| Severity | Type | Rule | Location | Message |
| --- | --- | --- | --- | --- |
| CRITICAL | VULNERABILITY | `javascript:S5443` | `scripts/visual-audit.mjs:15` | Make sure publicly writable directories are used safely here. |
| MINOR | VULNERABILITY | `javascript:S5332` | `scripts/visual-audit.mjs:27` | Using http protocol is insecure. Use https instead. |
| CRITICAL | BUG | `javascript:S2871` | `backend/scripts/validate-migrations.mjs:41` | Provide a compare function that depends on `String.localeCompare` to reliably sort alphabetically. |

## Scope & caveats

- **Scanned:** `frontend/src`, `backend`, `packages`, `scripts` (see `sonar-project.properties`).
- **Excluded:** `node_modules`, `dist*`, coverage/temp dirs, lockfiles, and all tests (`e2e/`, `**/*.test.*`, `**/*.spec.*`, `**/__tests__/**`) — tests were excluded from analysis entirely, so test code was not linted by Sonar.
- Root `supabase/` contains only `.temp/` — nothing missed there.
- **Backend TS accuracy:** `backend/tsconfig.json` failed to parse in the scanner ("No inputs were found… include: [scripts]"), so `backend/supabase` TypeScript was analyzed with merged compiler options (15 files) instead of the frontend program — type-aware rules are less precise there.
- One scanner ERROR line during analysis (the tsconfig above) makes the PowerShell exit code 1 even though the analysis itself succeeded (`EXECUTION SUCCESS`).

## Skipped / not done

- **Coverage:** not generated or imported. `frontend` has no coverage provider configured (`@vitest/coverage-v8` is not in devDependencies and `vitest.config.ts` has no coverage block), so coverage shows 0.0%. Generating it means adding that devDependency and running `vitest run --coverage`, then setting `sonar.javascript.lcov.reportPaths`.
- No code was changed to fix issues — this run only scanned and reported.
- Server data was relocated to `D:\sonarqube-data` (`sonar.path.data` in the SonarQube install's `conf/sonar.properties`) because C: had only 23.5 GB free and Elasticsearch requires 25.4 GB.

## Re-run

```powershell
# 1. Start server (if not running)
& "C:\Users\M Mohammed Rayyan\Downloads\sonarqube-26.12.0.136340\sonarqube-26.12.0.136340\bin\windows-x86-64\StartSonar.bat"

# 2. Scan (token: generate at http://localhost:9000 > My Account > Security if needed; do not commit it)
$env:SONAR_TOKEN = "<your-token>"
& "D:\sonar-scanner\sonar-scanner-8.5.0.16571-windows-x64\bin\sonar-scanner.bat"
```

Full scanner log: `sonar-scan.log`. Dashboard: http://localhost:9000/dashboard?id=ujrat
