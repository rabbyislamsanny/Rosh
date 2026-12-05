# Rosh Factory (রস ফ্যাক্টরি)

**Premium Bangladeshi Date Palm Jaggery (খেজুরের গুড়) E-Commerce Storefront & Admin Platform**

Rosh Factory is a focused, authentic Bangladeshi e-commerce platform built exclusively for traditional Date Palm Jaggery (**ঝোলা খেজুরের গুড়**, **পাটালি খেজুরের গুড়**, **দানাদার খেজুরের গুড়**, and **নলেন খেজুরের গুড়**), paired with a complete Role-Based Admin Dashboard (`/admin`).

## Key Features

- **Authentic Bengali Storefront**: Mobile-first storefront optimized for Facebook advertising traffic with hero storytelling, dynamic product catalog, variant weight selection, traditional sap-collection process, customer reviews, expandable FAQ, and floating WhatsApp/Order actions.
- **Server-Verified Cash-on-Delivery Checkout**: Validates Bangladeshi mobile numbers (`013`–`019`), checks stock availability, recalculates all prices/discounts/delivery fees on the server from database records, prevents duplicate submissions, and generates unique order codes (`RF-YYYYMMDD-XXXX`).
- **Private Admin Dashboard (`/admin`)**:
  - **Overview**: Real-time order metrics, status breakdown, revenue analytics chart, and recent orders.
  - **Product CRUD**: Multi-variant weight & pricing, stock tracking, multiple image gallery, featured flags, display order, and per-product SEO.
  - **Order Management**: Search by Order ID/name/phone, filter by status & date, inline status updates with audit history, edit customer/delivery info, printable invoice (`window.print()`), and CSV export.
  - **Website Content & Media**: Live editor for Bengali hero copy, about story, feature cards, testimonials, FAQs, and image upload manager (Supabase Storage or local fallback).
  - **Delivery & Business Settings**: Dhaka / Outside Dhaka delivery fees, free delivery threshold, minimum order amount, business contact & SEO metadata.
  - **Discord Order Alerts**: Optional server-side Discord webhook integration with live test trigger.
  - **RBAC & Ownership Transfer**: `OWNER`, `ADMIN`, and `MANAGER` roles with secure password-verified ownership transfer and full audit logs.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons
- **Backend**: Node.js + Express (`server.ts`)
- **Database & Storage**: Supabase PostgreSQL + Supabase Storage (with automatic local `node:sqlite` + `.data/uploads` persistence when Supabase credentials are not set)
- **Migrations**: Complete SQL schema & RLS policies in `supabase/migrations/001_initial_schema.sql`

## Quick Start (Local)

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin/login` for the Admin Dashboard.

On first visit to `/admin/login` (when `INITIAL_ADMIN_PASSWORD` is not set in `.env`), you will be prompted to set the initial password for the Owner account (`mdrabbyislamsanny1@gmail.com`). Once claimed, the setup route automatically locks.

## Project Export & Deployment

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for step-by-step instructions on setting up Supabase, pushing to GitHub, and deploying on Vercel. You can also download a clean secret-free ZIP archive directly from **Admin Dashboard -> Settings -> Download Project ZIP**.
