# Post-Quantum Cryptography (PQC) — Ujrat Status & Adoption Plan

**Date:** 2026-12-06 · **Scope:** Ujrat (React/Vite frontend on Vercel, Supabase Postgres/Auth/Storage, optional Stripe).
**Status key:** ✅ already done / verified · 🔎 needs checking · ⏸ future work · 👤 owner-only (dashboard/procurement).

## 1. Short answer

- There is no single "post-quantum key" and no regional switch. PQC is a **set of algorithms** (ML-KEM for key exchange, ML-DSA / SLH-DSA for signatures) that replace RSA/ECC where a future quantum computer would break them.
- **Ujrat's browser-to-server traffic is already hybrid post-quantum.** Both `ujrat.ninety5.in` and the Supabase project endpoint (`ipibagojxiwunazkfkdx.supabase.co`) negotiated **`X25519MLKEM768`** on TLS 1.3 when tested with a PQC-capable client (Node 26 / OpenSSL 3.5.9, 2026-12-06). This comes from the hosting providers' TLS terminators, not from app code — there is nothing to toggle in Ujrat.
- What remains is **app-level crypto-agility** (JWT signing algorithm, any future cryptographic e-signature) and **vendor evidence** for enterprise/government buyers. That is a plan, not a switch.
- "Enable in Gujarat" means: comply with CERT-In / Gujarat cyber-security guidance, keep provider TLS current, and produce a CBOM/QBOM on request. Gujarat does not operate a separate PQC enablement service.

## 2. What people mean by "the post-quantum key"

| Primitive | Standard | What it replaces | Where it is used |
|---|---|---|---|
| **ML-KEM** (Kyber) | FIPS 203 (Aug 2024) | RSA/ECDH key exchange | TLS handshakes, encrypted transport |
| **ML-DSA** (Dilithium) | FIPS 204 (Aug 2024) | RSA/ECDSA signatures | Code signing, document/JWT signatures |
| **SLH-DSA** (SPHINCS+) | FIPS 205 (Aug 2024) | RSA/ECDSA signatures, hash-based | Long-lived signatures, firmware |
| HQC | selected Mar 2025 as backup KEM | ML-KEM fallback | Future TLS diversity |

A PQC "key" is therefore a keypair for one of these algorithms. Enabling PQC means choosing the algorithm in each protocol/library, generating keys there, and rotating them — not importing one master key.

Symmetric crypto is a different story: AES-256 and SHA-256 are not broken by Shor's algorithm; Grover's algorithm only halves the security margin, so AES-256 (~128-bit post-quantum) and SHA-256 remain acceptable.

## 3. Where Ujrat's crypto actually lives — verified status

| Layer | What protects it today | PQC status |
|---|---|---|
| Browser → Vercel (app/HTML/API) | TLS 1.3 terminated by Vercel | ✅ Hybrid `X25519MLKEM768` negotiated. Legacy clients fall back to classical curves. |
| Browser → Supabase (Auth, PostgREST, Storage, Realtime) | TLS 1.3 at Supabase's edge | ✅ Hybrid `X25519MLKEM768` negotiated. |
| Supabase internal DB/storage encryption at rest | AES-256 (provider-managed) | ✅ Not broken by quantum computers. |
| Supabase Auth sessions | JWT | 🔎 Check the project's JWT signing key in Supabase Dashboard → Settings → API → JWT Keys. Legacy **HS256** with a ≥32-byte secret is ~128-bit post-quantum (Grover) and acceptable; **ES256/RS256** should move to ML-DSA when Supabase supports it. |
| Signed storage URLs | HMAC-SHA256 tokens | ✅ Symmetric, adequate; no action. |
| Password hashing | bcrypt | ✅ Not affected by quantum attacks on signatures/key exchange. |
| Contract acceptance records | name + UTC timestamp + IP, append-only table (`20261206000001`) | ✅ Evidence record, not a cryptographic signature. No RSA/ECC signature exists to forge or migrate. |
| UPI payment signing | Banking app / NPCI rails (outside Ujrat) | ➖ Not Ujrat's surface; depends on the customer's bank. |
| Optional Stripe card payments | Stripe TLS + webhook signatures (HMAC) | ➖ Provider-managed; HMAC is quantum-safe. |

The practical conclusion: **transport is already covered by the providers**. The remaining risk is not "turn on a key" — it is long-lived application signatures and vendor attestations.

## 4. What "enable it in Gujarat" really involves

There is no Gujarat-specific PQC flag. For a Gujarat-based SaaS the realistic requirements are:

1. **CERT-In alignment.** CERT-In publishes SBOM/QBOM/CBOM technical guidelines (CAWACH, Gujarat Technological University, hosts the v2 documents). A government/PSU buyer will ask for a **CBOM** (cryptography bill of materials) and a **QBOM** (quantum-readiness posture), not a toggle.
2. **Gujarat Cyber Security Policy.** The state's policy (announced 2025) focuses on AI-assisted defence and 24×7 monitoring for state entities; it does not mandate a PQC algorithm for private SaaS. Being able to answer "what TLS group, what signature algorithm, what is your migration date" satisfies the intent.
3. **Provider evidence.** Vercel/Supabase TLS termination is shared infrastructure; collect their PQC statements/attestations rather than promising PQC end-to-end yourself.
4. **Procurement language.** If Ujrat bids for Gujarat government/CII work, add a standard answer: hybrid ML-KEM on all public endpoints, AES-256 at rest, roadmap aligned to the DST task-force milestones.

## 5. India and global timelines (what is actually mandated)

- **India:** the DST Task Force on a Quantum-Safe Ecosystem published its migration roadmap in 2026. Targets for **Critical Information Infrastructure**: foundations by **31 Dec 2027**, high-priority systems by **31 Dec 2028**, full resiliency by **31 Dec 2029**. Regular enterprises: preparation 2028, high priority 2030, **full resiliency by 31 Dec 2033**. The CCA draft expert-committee report names **FIPS 203 ML-KEM** for key establishment and **FIPS 204 ML-DSA-44/65/87** for signatures.
- **As of 2026-12-06 there is no Act or rule that mandates PQC for a private SaaS product.** Treat the dates as procurement/roadmap targets, not a legal deadline. Re-check before publishing compliance claims.
- **NIST:** IR 8547 (draft) proposes deprecating quantum-vulnerable public-key algorithms after **2030** and disallowing them after **2035**.
- **"Prototype 7":** there is no published Indian milestone by that name. If it is an internal prototype number, map it to Phase 7 below; if it refers to a government track, use the CII dates above.

## 6. Adoption plan for Ujrat

| Phase | When | Work | Owner | Effort |
|---|---|---|---|---|
| **0. Baseline (done)** | 2026-12 | Verified hybrid TLS on both hostnames; documented crypto locations; made signature records append-only. | Eng | ✅ done |
| **1. Crypto inventory / CBOM** | Q1 2027 | One-page CBOM: TLS groups, JWT algorithm, HMAC tokens, at-rest encryption, provider dependencies. Keep in `docs/`. | Eng | 1 day |
| **2. Pin and monitor transport** | 2027 | Keep `X25519MLKEM768` enabled at both providers; add a quarterly TLS check to the ops runbook. Do not pin classical-only cipher suites in custom domains/load balancers. | Eng | ongoing |
| **3. JWT crypto-agility** | 2027–2028 | Confirm Supabase JWT algorithm. If ES256/RS256, track Supabase's ML-DSA support and plan a key rollover; if HS256, keep a ≥32-byte secret and document it. Never hand-roll ML-DSA in the browser. | Eng + 👤 Supabase | 0.5 day |
| **4. Cryptographic e-sign (only if product adds it)** | 2028 | If Ujrat moves from typed/drawn acceptance to cryptographic signatures, use **hybrid Ed25519 + ML-DSA-65**, store `algorithm`, `public_key`, and `signature` alongside the existing evidence row, and keep old rows unchanged. Verify server-side. | Eng | 3–5 days |
| **5. Buyer evidence** | 2028–2029 | CBOM/QBOM answer pack, provider attestations, security-questionnaire wording, pen-test scope item "PQC inventory". | Eng + 👤 sales | 2 days |
| **6. Deprecate classical-only paths** | 2030–2033 | Remove any RSA/ECC-only configuration, re-issue long-lived signatures, confirm full resiliency against the 2033 enterprise target. | Eng | 2–3 days |

No application-code change is required for Phase 0–2; the frontend and Supabase client keep using standard TLS.

## 7. What not to do

- Do not add a "PQC enable" toggle to Ujrat Settings — the key exchange happens in the TLS handshake, outside React.
- Do not implement ML-KEM/ML-DSA in JavaScript by hand. Use platform/provider implementations once they are available.
- Do not claim "post-quantum encrypted" for data at rest or for signatures. The accurate claim today is **"hybrid post-quantum TLS (X25519MLKEM768) on public endpoints; AES-256 at rest"**.
- Do not publish "Gujarat-mandated PQC" — no such mandate is published.

## 8. Reproduce the TLS check

```bash
# Requires OpenSSL 3.5+ (or Node 24+ with OpenSSL 3.5)
openssl s_client -connect ujrat.ninety5.in:443 -groups X25519MLKEM768 -tls1_3 </dev/null 2>/dev/null | grep -i "group\|MLKEM"
```

```js
// Node 26: prints the negotiated group
const tls = require('tls');
const s = tls.connect({ host: 'ujrat.ninety5.in', servername: 'ujrat.ninety5.in', port: 443, ecdhCurve: 'X25519MLKEM768' }, () => {
  console.log(s.getEphemeralKeyInfo()); // { type: 'TLSGroup', name: 'X25519MLKEM768' }
  s.end();
});
```

A browser check is available at Cloudflare's post-quantum test page (`pq.cloudflareresearch.com`); Chrome/Edge/Firefox negotiate hybrid PQC by default on supported platforms. Older clients fall back to X25519 — that is expected and is why the hybrid design exists.

## 9. Sources

- NIST FIPS 203 / 204 / 205 (Aug 2024): <https://csrc.nist.gov/pubs/fips/203/final>, <https://csrc.nist.gov/pubs/fips/204/final>, <https://csrc.nist.gov/pubs/fips/205/final>
- NIST IR 8547 (draft transition guidance): <https://csrc.nist.gov/pubs/ir/8547/ipd>
- DST Task Force / National Quantum Mission migration roadmap: <https://kavachq.in/india-roadmap>
- CCA draft PQC expert-committee report: <https://cca.gov.in/sites/files/pdf/news/DRAFT_PQC_EXPERT_COMMITTEE_REPORT%201.2.pdf>
- Cloudflare post-quantum TLS: <https://blog.cloudflare.com/post-quantum-visibility>
- CAWACH (Gujarat) SBOM/QBOM/CBOM guidelines: <https://cawach.gujgov.edu.in/>
