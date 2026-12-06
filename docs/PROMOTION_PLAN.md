# Ujrat Promotion Plan

Goal: get Indian freelancers to sign up, create their first GST invoice, and get paid via UPI — without ad spend to start.

## Who this is for

- Freelance designers, developers, writers, and consultants in India.
- Two pains, in order: (1) payment portals take ~3%, (2) GST invoicing is confusing (CGST/SGST/IGST, HSN/SAC, LUT exports).
- Best first users: freelancers already billing ₹50k+/month who feel the 3% cut, and new freelancers who need a correct GST invoice on day one.

## Message (use everywhere, word for word)

> Stop losing 3% on invoices. Get paid directly via zero-fee UPI.

Proof points we can show, not just claim:
- A real invoice total split (CGST/SGST vs IGST) from the product.
- "₹0 fee" next to a paid UPI invoice.
- Client portal link: client approves, signs, pays, downloads — no account for the client.

## Step 0 — before any promotion (measurement)

There is no product analytics today. Add privacy-friendly analytics (Plausible, Umami, or Vercel Analytics) and track only these events:

1. `landing_view` → `signup_started` → `signup_completed` (conversion %)
2. `first_invoice_created`, `first_invoice_sent`, `first_payment_received` (activation)
3. `portal_link_copied` / `whatsapp_share_clicked` (the growth loop)
4. UTM parameters on every campaign link (`utm_source`, `utm_campaign`)

Rule: no promotion spend or launch until event 1–3 are visible in a dashboard. Launching blind wastes the one shot.

## Assets to produce (one weekend of work)

| Asset | Spec | Used for |
|---|---|---|
| 60–90 sec demo video | Screen recording: create invoice → share WhatsApp link → client pays UPI → invoice marked Paid. Captions burned in, no voiceover needed. | Product Hunt, X, LinkedIn, landing hero loop |
| GIF, 6 sec loop | Invoice total → "Paid" stamp | X posts, Indie Hackers, Reddit text posts |
| 4 screenshots | Dashboard, invoice editor with GST split, client portal payment, contract signing. Dark + light not needed — pick the better-looking mode. | Product Hunt gallery (1270×760), landing, docs |
| Founder story post | "I was paying 3% on every invoice. So I built the fix." 300 words, honest, no hype words. | Product Hunt story, LinkedIn, X thread, Medium/dev.to |
| Share copy pack | 5 WhatsApp messages, 5 X one-liners, 3 LinkedIn hooks — all with the same headline | Every channel below |
| Free GST calculator page | Extend the existing /gst page with a working GST split calculator (reuse the tax engine in read-only form). Ungated, no signup wall. | SEO (`gst calculator`, `gst on invoice` searches), lead magnet shared as "use this free tool" |

## Launch sequence

### Week 1 — Product Hunt + build in public
- Ship on Product Hunt (Tuesday–Thursday, 12:01am PT). Gallery: demo video first, then screenshots.
- X (Twitter) thread same day: the 3% math on ₹1 lakh billing = ₹36,000/year lost. Show the paid invoice screenshot.
- Reply to every comment within the hour. Ask users one question: "portal fee or GST pain — which hurts more?"

### Week 2 — communities (value first, link second)
- LinkedIn founder post + comment in 3–5 freelancer/designer groups. One specific number, one screenshot.
- Reddit: r/developersIndia, r/DesignIndia-type communities — only where self-promotion posts are allowed; lead with the free GST calculator, mention Ujrat once at the end.
- Discord/Slack design & dev communities: share the demo GIF in #showcase-style channels.

### Week 3–4 — SEO content compounders (already half-built)
- The /gst, /upi, /contracts, /faq pages exist. Add one page per real search: "invoice format for freelancers", "GST invoice sample", "194J TDS explained", "LUT for freelancers". Each page: correct answer first, product screenshot second, signup CTA third.
- Keep sitemap.html titles plain-language; submit to Google Search Console; check impressions weekly.

### Ongoing — the loop we already have
- Every invoice shared by WhatsApp puts the client portal in front of a new business contact. Add a tiny "Powered by Ujrat — free for freelancers" line to the portal footer and invoice print view. That is free distribution on every invoice ever sent.
- Ask the first 20 happy users for a one-line testimonial + screenshot. Publish on landing. Nothing converts like a named peer.
- Referral: keep it simple — "invite a freelancer friend" inside the dashboard after their first paid invoice moment (peak happiness). No reward mechanics needed while free.

## What NOT to spend on yet

- Paid ads: the landing converts unknown %; fix measurement and the demo assets first. Revisit only with activation numbers.
- Influencer posts: one honest demo video beats ten paid mentions.
- Discounts or "pro" tiers: the product is free today; promotion copy must never promise pricing that does not exist.

## Weekly scoreboard (review every Monday, 15 minutes)

- Signups, landing→signup conversion %
- Activations: first invoice sent / week
- First payments received / week
- Portal links shared / week (the loop metric)
- Top search queries bringing visitors (Search Console) → next content page

## Launch checklist (tick in order)

- [ ] Analytics live, 4 events firing
- [ ] Demo video + GIF recorded
- [ ] 4 screenshots captured at 1270×760
- [ ] Founder story written
- [ ] GST calculator live on /gst
- [ ] Portal footer "Powered by Ujrat" line shipped
- [ ] Product Hunt ship page drafted (not launched)
- [ ] UTM links prepared per channel
- [ ] First 20 users personally asked for testimonials
