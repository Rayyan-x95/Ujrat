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

## 30-day execution calendar (initial users, zero ad spend)

Target for month one: 100 signups, 30 activated (first invoice sent), 10 with a first payment received. Manual effort beats ads at this size.

### Days 1–3 — measure and capture
- Install privacy-friendly analytics (Plausible / Umami / Vercel Analytics). Track: landing view → signup started → signup done → first invoice created → first invoice sent → first payment.
- Add an email capture on the landing page and the /gst page ("GST invoice checklist PDF" or the calculator itself). No capture, no list — this replaces any bought list, legitimately.
- Ship the "Powered by Ujrat" line in the client portal footer and invoice print view. Every invoice you send is now an ad.

### Days 4–10 — warm users, by hand
- List 20 freelancers you already know (past clients, peers, community contacts). Message each personally (WhatsApp/LinkedIn DM, not bulk email): one honest paragraph + the demo GIF. Goal is a 15-minute feedback call, not a sale.
- Onboard the first 10 personally: watch them create an invoice, fix every confusion live. Their words become your testimonials and your copy.
- Post the founder story on LinkedIn and X: "I was paying 3% on every invoice. So I built the fix." One number, one screenshot, no hype words.

### Days 8–14 — launch surfaces
- Product Hunt launch (Tue–Thu). Gallery: demo video first, then 3 screenshots. Reply to every comment within the hour.
- Indie Hackers post the same story, aimed at makers.
- X thread: the 3% math on ₹1 lakh/month (₹36,000/year) with a paid-invoice screenshot.

### Days 12–21 — communities, value first
- LinkedIn: find "open to work / available for freelance" posts daily. Comment helpfully first; connect only where conversation is welcome. ~20 genuine touches/day beats 500 cold mails.
- X: reply to freelancers complaining about portal fees or invoice tools. Help first, link second, only when relevant.
- Reddit and Discord/Slack design+dev servers: share the free GST calculator or the 6-second GIF where self-promotion is allowed. Follow each community's rules exactly.
- Small Indian freelancer YouTubers/podcasters: offer the free tool for their audience + a 20-minute demo. Micro-creators reply fast and cost nothing.

### Days 15–30 — search compounding + loop
- Ship the GST calculator on /gst (ungated). Add one plain-language page per real search: "invoice format for freelancers", "GST invoice sample", "TDS 194J explained for freelancers", "LUT certificate for freelancers".
- Submit product to free startup directories (Product Hunt collections, BetaList-style lists, Indian SaaS roundups).
- In-product referral moment: right after a user's first invoice is marked Paid, show a one-line ask: "Know a freelancer losing 3%? Share Ujrat." Peak-happiness sharing converts; banner begging does not.

### Weekly scoreboard (Mondays, 15 minutes)
Signups · landing→signup % · activated (first invoice sent) · first payments · portal links shared · top search queries. Next week's content comes from the search queries, next week's outreach comes from activation drop-offs.

## Social launch copy (paste-ready)

Status: LinkedIn teaser is live; Mon/Wed/Fri/Sun posts are scheduled natively in LinkedIn.
X and Reddit are below for manual posting (automation was bot-walled twice — manual paste is safer for the accounts).

### X — teaser (post live today)
Freelancers: portal apps take ~3% of every invoice.
On ₹1L/month billed, that's ₹36,000/year gone.
How many of you just accept it?
Building something around this. More soon.

### X — Friday Dec 11, 10:00 AM (schedule in X: compose -> calendar icon -> date/time -> Schedule)
It has a name now: Ujrat.

Last week I asked what portal apps take from your invoices. For me: ~₹3,000/month, silently gone.

So we built the fix:
• 0% fee UPI payments — clients pay your QR directly
• GST invoices done right (CGST/SGST/IGST auto-split)
• Client portal: approve, sign, pay, download — no account needed

Free today: ujrat.ninety5.in
First invoice takes 2 minutes. Tell me what's broken.

### X — Sunday Dec 13, 11:00 AM (schedule same way)
One week ago I asked freelancers what portal fees cost them.

Friday we revealed Ujrat — free GST invoicing + zero-fee UPI payments.

Onboarding our first users personally this week and fixing every rough edge they find.

Losing ~3% to a portal? Try it free: ujrat.ninety5.in
Tell me your biggest invoicing headache — I read every reply.

### Reddit — r/freelance (post today, no link)
Title: How much do portal fees actually cost you every month? I calculated mine and I'm annoyed
Body: Freelance designer/developer here. I billed about ₹1,00,000 last month through a portal app and roughly ₹3,000 never reached my bank. Worked out over a year, that's about ₹36,000 — for what, exactly?
How do you handle client payments? Direct UPI? An invoicing tool? Do you just price the fee into your quotes?
Genuinely curious how others deal with this. (Asking partly because I've been quietly building something around it — will share if people think it's useful.)

### Reddit — r/graphic_design (post 2-3 hours later)
Title: Designers: how are you invoicing clients without losing 3% to portals?
Body: I do branding/UI work for mostly Indian clients. Invoicing is the messy part: portal takes its cut, then GST paperwork (CGST/SGST vs IGST, HSN/SAC codes) is a separate headache on top.
Lately I've been wondering how other designers handle it. Do you bill through a portal and eat the fee? Direct UPI + a spreadsheet? An invoicing tool?
Especially curious about the GST side — what do you put on invoices for design services?
(Partly asking because I've been building something for exactly this — will share if people think it's useful.)

### Reddit — r/videoediting (post a few hours after the above)
Title: Video editors: how do you invoice clients without the 3% portal cut?
Body: Per-project billing as an editor: clients pay, portal skims ~3%, and tracking who paid what (and the GST invoice for it) falls on me.
₹1L a month billed becomes ~₹3,000/month gone, ~₹36,000 a year. That's a new lens, gone.
How do you handle payments + invoicing today? Direct UPI with manual tracking? A tool? Do you just fold the fee into your rates?
Also curious about the GST side for editing services — HSN/SAC, inter-state IGST, all of it.
(Asking partly because I've been quietly building something around this — happy to share if useful.)

Reddit notes: stagger the three posts by a few hours with different wording (already tailored). No links in Day-0 posts. Disclose founder status in the Friday reveal replies. If a mod removes one, do not repost aggressively — ask in modmail instead.

## Product Hunt launch draft (fill gallery on launch day)

Tagline options (pick one, max 60 chars):
- GST invoices + zero-fee UPI payments for freelancers
- Stop paying 3% portal fees. Invoice free, get paid by UPI.
- Freelance invoicing India: GST invoices, contracts, 0% fee UPI

First comment (post immediately after launch):
Hi hunters — I'm Mohammed, a freelance developer from India. Portal apps kept taking ~3% of every invoice I sent (about ₹36,000/year on ₹1L/month billing), and GST invoicing was a spreadsheet + CA-phone-call mess.
So I built Ujrat: free workspace where invoices split CGST/SGST/IGST automatically, clients approve proposals/sign contracts/pay by UPI QR through a no-signup portal link, and I keep 100% of every payment.
Live today, free for freelancers. Roast me in the comments — what breaks first for your workflow?

Gallery (capture from the live app, 1270x760 PNG):
1. Dashboard with outstanding + chart (dark mode)
2. Invoice editor showing CGST/SGST split + total (light mode)
3. Client portal payment screen with UPI QR
4. Contract signature screen
Optional 5th: 6-second GIF of invoice -> WhatsApp share -> Paid stamp.

Launch-day checklist:
- [ ] Ship Tuesday-Thursday, 12:01 AM PT (set launch time the night before, IST morning works)
- [ ] Maker profile complete + first comment posted within 5 minutes
- [ ] Reply to every comment within the hour; ask one question back
- [ ] Announcement posts ready: LinkedIn (Friday reveal already queued), X thread, Indie Hackers
- [ ] ujrat.ninety5.in uptime + signup funnel checked that morning (analytics live)
- [ ] Thank-you replies to every hunter; log feature requests from contact@ninety5.in into the internal tracker the same day

Other free launch surfaces (after X/Reddit manual posts):
- Indie Hackers: founder story post (same text as first comment, longer)
- BetaList / Uneed / StartupBase-style free directories: submit with the 4 screenshots + tagline above
- dev.to: technical write-up later ("How the GST split engine works") once users exist to be honest about traction
