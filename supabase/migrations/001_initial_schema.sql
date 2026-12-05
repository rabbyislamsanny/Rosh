-- Rosh Factory (রস ফ্যাক্টরি) — Complete Supabase PostgreSQL Schema & RLS Migration
-- Run this migration in Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- 1. profiles (linked to Supabase Auth users or local admin profiles)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  display_name text not null,
  avatar_url text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. admin_users (RBAC: OWNER, ADMIN, MANAGER)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null check (role in ('OWNER', 'ADMIN', 'MANAGER')),
  password_hash text,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_admin_users_role on public.admin_users(role);
create index if not exists idx_admin_users_email on public.admin_users(email);

-- 3. categories (exclusively Date Palm Jaggery varieties)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name_bn text not null,
  name_en text not null,
  slug text not null unique,
  description text not null default '',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name_bn text not null,
  name_en text not null,
  slug text not null unique,
  short_description text not null default '',
  full_description text not null default '',
  weight_label text not null default '1 kg',
  regular_price integer not null check (regular_price >= 0),
  sale_price integer check (sale_price is null or sale_price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  images jsonb not null default '[]'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_available on public.products(is_available, display_order);

-- 5. product_variants (weight & variant pricing)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  weight_grams integer not null default 1000,
  regular_price integer not null check (regular_price >= 0),
  sale_price integer check (sale_price is null or sale_price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  sku text not null default '',
  is_default boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_variants_product on public.product_variants(product_id, display_order);

-- 6. customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  district text not null default '',
  thana text not null default '',
  full_address text not null default '',
  total_orders integer not null default 0,
  total_spent integer not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_customers_phone on public.customers(phone);

-- 7. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  district text not null,
  thana text not null,
  full_address text not null,
  delivery_zone text not null check (delivery_zone in ('inside_dhaka', 'outside_dhaka')),
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  delivery_charge integer not null default 0 check (delivery_charge >= 0),
  total_amount integer not null check (total_amount >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  customer_note text not null default '',
  admin_note text not null default '',
  assigned_admin_id uuid references public.admin_users(id) on delete set null,
  client_request_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_code on public.orders(order_code);
create index if not exists idx_orders_phone on public.orders(customer_phone);
create index if not exists idx_orders_status_created on public.orders(status, created_at desc);

-- 8. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text not null,
  unit_price integer not null check (unit_price >= 0),
  regular_unit_price integer not null check (regular_unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total integer not null check (line_total >= 0)
);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- 9. order_status_history
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  old_status text,
  new_status text not null,
  changed_by text,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_order_history_order on public.order_status_history(order_id, created_at desc);

-- 10. website_settings (singleton storefront & delivery configuration)
create table if not exists public.website_settings (
  id text primary key default 'default',
  brand_name_en text not null default 'Rosh Factory',
  brand_name_bn text not null default 'রস ফ্যাক্টরি',
  hero_headline text not null,
  hero_subtitle text not null,
  hero_image text not null default '',
  hero_primary_cta text not null default 'এখনই অর্ডার করুন',
  hero_secondary_cta text not null default 'আমাদের পণ্য দেখুন',
  about_title text not null,
  about_story text not null,
  about_image text not null default '',
  why_choose_title text not null,
  why_choose_cards jsonb not null default '[]'::jsonb,
  process_title text not null,
  process_subtitle text not null,
  process_steps jsonb not null default '[]'::jsonb,
  footer_description text not null,
  copyright_text text not null,
  business_phone text not null,
  whatsapp_number text not null,
  facebook_url text not null default '',
  instagram_url text not null default '',
  business_address text not null,
  dhaka_delivery_charge integer not null default 70,
  outside_dhaka_delivery_charge integer not null default 130,
  free_delivery_threshold integer not null default 2000,
  min_order_amount integer not null default 300,
  currency_symbol text not null default '৳',
  seo_title text not null,
  seo_description text not null,
  seo_keywords text not null,
  updated_at timestamptz not null default now()
);

-- 11. testimonials
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_location text not null default '',
  rating integer not null default 5 check (rating between 1 and 5),
  quote text not null,
  product_name text not null default '',
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 12. faqs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 13. notification_settings (server-only Discord webhook config)
create table if not exists public.notification_settings (
  id text primary key default 'default',
  discord_enabled boolean not null default false,
  discord_webhook_url text not null default '',
  notify_on_new_order boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 14. ownership_transfer_logs
create table if not exists public.ownership_transfer_logs (
  id uuid primary key default gen_random_uuid(),
  previous_owner_id uuid references public.admin_users(id) on delete set null,
  previous_owner_email text not null,
  new_owner_id uuid references public.admin_users(id) on delete set null,
  new_owner_email text not null,
  previous_owner_action text not null check (previous_owner_action in ('demoted', 'removed')),
  note text not null default '',
  transferred_at timestamptz not null default now()
);

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'admin_users', 'categories', 'products', 'product_variants', 'customers', 'orders', 'website_settings', 'notification_settings']
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', t, t);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end;
$$;

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.website_settings enable row level security;
alter table public.testimonials enable row level security;
alter table public.faqs enable row level security;
alter table public.notification_settings enable row level security;
alter table public.ownership_transfer_logs enable row level security;

-- Helper to verify active admin membership via Supabase Auth email
create or replace function public.is_active_admin()
returns boolean as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and is_active = true
  );
$$ language sql security definer stable;

create or replace function public.is_owner_admin()
returns boolean as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and role = 'OWNER'
      and is_active = true
  );
$$ language sql security definer stable;

-- Public read-only storefront policies
create policy "Public read active categories" on public.categories for select using (is_active = true or public.is_active_admin());
create policy "Public read available products" on public.products for select using (is_available = true or public.is_active_admin());
create policy "Public read product variants" on public.product_variants for select using (true);
create policy "Public read website settings" on public.website_settings for select using (true);
create policy "Public read active testimonials" on public.testimonials for select using (is_active = true or public.is_active_admin());
create policy "Public read active faqs" on public.faqs for select using (is_active = true or public.is_active_admin());

-- Strict admin-only policies (Note: server-side API routes use Service Role key after verifying session & RBAC)
create policy "Admins manage catalog" on public.categories for all using (public.is_active_admin());
create policy "Admins manage products" on public.products for all using (public.is_active_admin());
create policy "Admins manage variants" on public.product_variants for all using (public.is_active_admin());
create policy "Admins manage customers" on public.customers for all using (public.is_active_admin());
create policy "Admins manage orders" on public.orders for all using (public.is_active_admin());
create policy "Admins manage order items" on public.order_items for all using (public.is_active_admin());
create policy "Admins manage order history" on public.order_status_history for all using (public.is_active_admin());
create policy "Admins manage website settings" on public.website_settings for all using (public.is_active_admin());
create policy "Admins manage testimonials" on public.testimonials for all using (public.is_active_admin());
create policy "Admins manage faqs" on public.faqs for all using (public.is_active_admin());
create policy "Admins read notification settings" on public.notification_settings for select using (public.is_active_admin());
create policy "Admins update notification settings" on public.notification_settings for update using (public.is_active_admin());
create policy "Admins read profiles" on public.profiles for select using (public.is_active_admin());
create policy "Admins read admin_users" on public.admin_users for select using (public.is_active_admin());
create policy "Owner manages team" on public.admin_users for all using (public.is_owner_admin());
create policy "Owner reads transfer logs" on public.ownership_transfer_logs for select using (public.is_owner_admin());

-- Create Supabase Storage bucket for product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admins upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_active_admin());

create policy "Admins delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_active_admin());
