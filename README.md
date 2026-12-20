# Harding Accounting & Consulting website

A lightweight, static single-page website for Harding Accounting & Consulting, built from `DESIGN.md`.
There is no build step. It is plain HTML, CSS and JavaScript, plus one serverless function for the enquiry form.

## Structure

```
index.html            Home: header, hero, values, services, about summary, contact, footer
about.html            About us: founder intro, how we work, who we help, qualifications, call to action
privacy.html          Draft privacy policy (awaiting approved wording)
assets/css/styles.css Design tokens and all styles (mobile first: 640 / 768 / 1024px)
assets/js/main.js     Mobile menu, in-page link focus handling, form validation and submission
assets/fonts/         Self-hosted Libre Baskerville and Inter (SIL Open Font License)
assets/img/           Favicon
api/enquiry.js        POST /api/enquiry: server-side validation, spam checks, sends email via Resend
tests/                Tests for the enquiry endpoint (`npm test`)
```

## Running locally

To view the page:

```bash
npm run serve
```

To run the site with the enquiry endpoint, use the [Vercel CLI](https://vercel.com/docs/cli):

```bash
npm run dev
```

Run the endpoint tests (Node 18+):

```bash
npm test
```

## Enquiry form

The form posts JSON to `/api/enquiry`. The function validates every field on the server, rejects
likely spam (a hidden honeypot field, a minimum fill time, and a link count) and emails the enquiry
using [Resend](https://resend.com). Set these environment variables in the hosting dashboard.
Never commit them:

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key |
| `ENQUIRY_TO_EMAIL` | Confirmed business inbox that receives enquiries |
| `ENQUIRY_FROM_EMAIL` | Verified sender, e.g. `Harding website <website@your-domain>` |

Until they are set, the endpoint returns an error and the visitor sees a clear "could not be sent"
message. Nothing is silently simulated. To use a different email provider, change `sendEmail()` in
`api/enquiry.js`. To host somewhere other than Vercel, adapt the handler signature for that platform.

## Placeholders to replace before launch

Search the code for `PRE-LAUNCH` and `data-placeholder`.

- [ ] **Logo**: a temporary logo (H monogram + wordmark, lettering outlined from Libre Baskerville) is in `assets/img`. Replace `logo-navy.svg`, `logo-ivory.svg` and `favicon.svg` with the approved artwork, keeping the file names.
- [x] **Services**: confirmed list in place. If it changes, update the services list, the form's select options and `SERVICES` in `api/enquiry.js` together.
- [ ] **About copy**: `about.html` has sample founder text (marked "Sample text"), a photo placeholder and a qualifications placeholder. Replace with the founder's own name, photo and story; add qualifications only once verified, or remove that section.
- [ ] **Imagery**: the hero uses a brand-led line illustration and the about section uses a navy brand panel. Swap in authentic founder, office or North Wales photography when available (`<img>` with width/height, alt text, `loading="lazy"` below the fold, and WebP/AVIF sources).
- [ ] **Contact details**: telephone (07487 599589) and service area (North Wales) are in. Still to add: the business email, as a `mailto:` link in the contact section and footer (remove `data-placeholder`).
- [ ] **Privacy policy**: replace the draft in `privacy.html` with approved wording and remove `noindex`.
- [ ] **Regulatory information**: add registration or professional body details in the footer only once supplied and verified.
- [ ] **Social metadata**: add the live URL (`og:url`, canonical link) and a 1200×630 share image.
- [ ] **Structured data**: `AccountingService` JSON-LD with name, telephone and area served is in `index.html`. Add the email and URL once confirmed.
- [ ] Configure the email variables and test a successful submission and a failed one.
- [ ] Check keyboard navigation, focus indicators and contrast; test at 375, 768 and 1440px.
