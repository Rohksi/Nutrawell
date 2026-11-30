# Nutrawell web app

The working Nutrawell platform from the business model canvas: creator bio-link pages, verified consultations with in-app payment, chat and video calls, prescriptions that turn into shoppable carts, brand comparison, photo calorie AI, meal/workout/weight tracking, a lifelong health record, a creator dashboard with earnings and referrals, a brand portal with featured shelf placement, and an admin console for verification, refunds and support.

Built with Next.js 15, Postgres (Drizzle ORM) and Tailwind CSS.

## What's in it

| Who | Pages | Business-model piece |
|---|---|---|
| Followers / clients | `/c/<handle>` bio-link page, `/book/<handle>`, `/me` (today), `/me/track`, `/me/record`, `/me/rx/<id>`, `/shop`, `/shop/compare`, `/me/cart`, `/me/orders`, `/me/premium`, `/me/support` | Quick login via bio link, consults, shoppable prescriptions (2–3 options each), brand comparison, calorie photo tracking, workout logging, lifelong health record, premium subscription (₹199), support & refunds |
| Nutritionists & doctors | `/pro/onboarding`, `/pro`, `/pro/availability`, `/pro/bookings/<id>`, `/pro/clients`, `/pro/earnings` | Licence verification, bookings, chat/call, client records (CRM), prescriptions, 90% of consult fees, 5% product commission, creator-to-creator referrals (₹2,000), professional plan (₹999) |
| Supplement brands | `/brand/onboarding`, `/brand`, `/brand/products` | FSSAI-checked listings, supplier or partner (affiliate) fulfilment, featured shelf (₹10,000 / 30 days), sales and prescription analytics |
| Nutrawell team | `/admin`, `/admin/verify`, `/admin/support` | Revenue by stream (product margin, shelf fees, 10% consult take-rate, 5% affiliate, subscriptions, pro plans), verification queue, refunds, tickets, order fulfilment |

## Run it on your laptop

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no `DATABASE_URL`, the app uses an embedded Postgres stored in `./.data`, creates the tables and loads sample data (fictional creators, brands, products and a demo client with 2 weeks of history). Delete `.data` to start fresh.

On the login page, the **Demo accounts** panel logs you in with one click as a client, a nutritionist, a brand or an admin. For the full OTP flow, type any 10-digit number: in demo mode the code is shown on screen.

## Deploy to Vercel

1. **Put the code on GitHub.** From this folder:
   ```bash
   git init && git add -A && git commit -m "Nutrawell web app"
   ```
   Create an empty repository on github.com, then push to it (GitHub shows the two commands).
2. **Import it in Vercel.** vercel.com → Add New → Project → pick the repository → Deploy. Next.js is detected automatically.
3. **Add a database.** In the Vercel project: Storage → Create → **Neon** (free Postgres). Connect it to the project; it sets `DATABASE_URL` for you.
4. **Add environment variables** (Settings → Environment Variables):
   - `SESSION_SECRET`: any long random string (`openssl rand -base64 32`)
   - `DEMO_MODE`: `true` while you pitch, `false` before real users sign up
5. **Redeploy** (Deployments → ⋯ → Redeploy). The first request creates the tables and loads the sample data.

Your site is live at `https://<project>.vercel.app`. Add your own domain under Settings → Domains.

> **Important:** while `DEMO_MODE=true`, anyone with the link can use the one-click demo logins, including the **admin** account. That's what you want for a pitch demo. Set `DEMO_MODE=false` before you share the site with real users.

## Turning on the real integrations

Each one switches on by itself when its keys are present. Without them, the app runs a working demo version.

| Feature | Demo mode without keys | Variables to add |
|---|---|---|
| Payments | Simulated checkout page | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (test keys from dashboard.razorpay.com → Settings → API Keys). Refunds approved in `/admin/support` are sent to Razorpay automatically. |
| Calorie photo AI | Sample Indian meal estimate | `ANTHROPIC_API_KEY` (console.anthropic.com). Uses Claude to identify each food and portion. |
| OTP by SMS | Code shown on screen | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` |
| Video calls | Works already | Free Jitsi Meet rooms, unique to each booking |

## Business rules

All fees live in `src/lib/util.ts` (`FEES`) and match the launch financial model: 10% consult take-rate, 5% creator product commission, 5% affiliate commission, ₹199 premium, ₹10,000 shelf, ₹999 professional plan, ₹2,000 referral reward.

## Project layout

```
src/
  app/            pages (App Router) and server actions (app/actions)
  components/     shared UI, charts, chat, health record
  db/             schema.ts (Drizzle), ddl.ts (CREATE TABLE), seed.ts (sample data)
  lib/            auth (OTP + sessions), payments (Razorpay/demo), ai (calorie AI), catalog, records
```
