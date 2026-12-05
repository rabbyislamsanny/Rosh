# GitHub, Supabase & Vercel Deployment Guide — Rosh Factory (রস ফ্যাক্টরি)

## 1. Set Up Supabase Project

1. Sign in to [Supabase](https://supabase.com) and create a new project (`rosh-factory`).
2. Open **SQL Editor** in your Supabase dashboard.
3. Copy the entire contents of `supabase/migrations/001_initial_schema.sql` and run it. This creates all 14 tables (`profiles`, `admin_users`, `categories`, `products`, `product_variants`, `customers`, `orders`, `order_items`, `order_status_history`, `website_settings`, `testimonials`, `faqs`, `notification_settings`, `ownership_transfer_logs`), indexes, triggers, Row Level Security (RLS) policies, and the `product-images` Storage bucket.
4. Go to **Project Settings -> API** and note:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (keep strictly server-side!)

## 2. Prepare Environment Variables

Never commit `.env` files or secrets to GitHub. Configure these variables in Vercel **Project Settings -> Environment Variables**:

| Variable | Description | Required |
|---|---|---|
| `APP_URL` | Your production URL (e.g. `https://roshfactory.com`) | Yes |
| `SUPABASE_URL` | Supabase Project URL | Production |
| `SUPABASE_ANON_KEY` | Supabase public anon key | Production |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-only service role key | Production |
| `SESSION_SECRET` | Random 32+ character string for admin session signing | Yes |
| `INITIAL_ADMIN_EMAIL` | Initial Owner email (`mdrabbyislamsanny1@gmail.com`) | Yes |
| `INITIAL_ADMIN_PASSWORD` | Initial Owner password (leave unset to claim once via UI) | Optional |
| `DISCORD_WEBHOOK_URL` | Optional Discord webhook URL for order alerts | Optional |

## 3. Push to GitHub

If you downloaded the `rosh-factory.zip` archive from the Admin Dashboard:

```bash
unzip rosh-factory.zip
cd rosh-factory
git init
git add .
git commit -m "Initial Rosh Factory e-commerce platform"
git branch -M main
git remote add origin https://github.com/<your-username>/rosh-factory.git
git push -u origin main
```

## 4. Deploy to Vercel

1. Go to [Vercel](https://vercel.com/new) and import your `rosh-factory` GitHub repository.
2. Add all environment variables from Step 2.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Click **Deploy**.

## 5. First-Run Owner Setup

1. Visit `https://<your-domain>/admin/login`.
2. If `INITIAL_ADMIN_PASSWORD` was not pre-set in environment variables, complete the one-time Owner Setup form for `mdrabbyislamsanny1@gmail.com`.
3. Once claimed, the setup endpoint locks permanently.
4. From the Admin Dashboard, customize products, upload photos, adjust delivery charges, and optionally configure Discord notifications.
