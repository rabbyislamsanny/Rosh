import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import JSZip from 'jszip';
import {
  claimInitialOwnerPassword,
  createOrderServerVerified,
  createProductAdmin,
  createTeamMemberAdmin,
  deleteFaqAdmin,
  deleteMediaAssetAdmin,
  deleteOrderAdmin,
  deleteProductAdmin,
  deleteTeamMemberAdmin,
  deleteTestimonialAdmin,
  getAdminByEmail,
  getAdminById,
  getAllProductsAdmin,
  getNotificationSettingsAdmin,
  getOverviewMetrics,
  getProductBySlug,
  getStorefrontData,
  getUploadsDir,
  getWebsiteSettingsAdmin,
  initDatabase,
  listCustomersAdmin,
  listFaqsAdmin,
  listMediaAssetsAdmin,
  listOrdersAdmin,
  listOwnershipTransferLogsAdmin,
  listTeamMembersAdmin,
  listTestimonialsAdmin,
  needsInitialOwnerClaim,
  saveMediaAssetAdmin,
  transferOwnershipAdmin,
  updateAdminLastLogin,
  updateAdminPassword,
  updateAdminProfile,
  updateNotificationSettingsAdmin,
  updateOrderAdmin,
  updateProductAdmin,
  updateTeamMemberAdmin,
  updateWebsiteSettingsAdmin,
  upsertFaqAdmin,
  upsertTestimonialAdmin,
  type InternalAdminRecord,
} from './server/db';
import {
  hashPassword,
  signSessionToken,
  verifyEnvInitialPassword,
  verifyPassword,
  verifySessionToken,
} from './server/auth';
import {
  isAllowedDiscordWebhookUrl,
  sendDiscordOrderNotification,
  sendDiscordTestNotification,
} from './server/discord';
import { canPerformAdminAction, type AdminPermission } from './src/lib/commerce';

declare global {
  namespace Express {
    interface Request {
      adminUser?: InternalAdminRecord;
    }
  }
}

initDatabase();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Serve locally uploaded media safely
app.use('/uploads', express.static(getUploadsDir()));

// Dynamic SEO: robots.txt & sitemap.xml
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const data = await getStorefrontData();
    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/checkout`,
      ...data.products.map((p) => `${baseUrl}/products/${encodeURIComponent(p.slug)}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u}</loc>\n    <changefreq>daily</changefreq>\n    <priority>${
            u === `${baseUrl}/` ? '1.0' : '0.8'
          }</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch {
    res.status(500).send('');
  }
});

// Auth Middleware
async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'অননুমোদিত প্রবেশ। অনুগ্রহ করে আবার লগইন করুন।' });
    return;
  }

  const admin = await getAdminById(payload.adminId);
  if (!admin || !admin.is_active) {
    res.status(401).json({ error: 'অ্যাডমিন অ্যাকাউন্ট সক্রিয় নেই।' });
    return;
  }

  req.adminUser = admin;
  next();
}

function requirePermission(perm: AdminPermission) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.adminUser || !canPerformAdminAction(req.adminUser.role, perm)) {
      res.status(403).json({ error: 'এই কাজটি করার অনুমতি আপনার নেই।' });
      return;
    }
    next();
  };
}

// ---------- Public Storefront & Order APIs ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'Rosh Factory' });
});

app.get('/api/storefront', async (_req, res) => {
  try {
    const payload = await getStorefrontData();
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load storefront' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const product = await getProductBySlug(String(req.params.slug));
    if (!product || !product.is_available) {
      res.status(404).json({ error: 'পণ্যটি পাওয়া যায়নি।' });
      return;
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load product' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const result = await createOrderServerVerified(req.body || {});
    if (!result.ok) {
      res.status(result.status).json({ error: result.message, errors: result.errors });
      return;
    }

    // Fire non-blocking Discord notification if enabled & not duplicate
    if (!result.duplicate) {
      try {
        const notif = await getNotificationSettingsAdmin();
        const settings = await getWebsiteSettingsAdmin();
        if (notif.discord_enabled && notif.notify_on_new_order && notif.discord_webhook_url) {
          void sendDiscordOrderNotification(
            notif.discord_webhook_url,
            result.order,
            settings.currency_symbol
          );
        }
      } catch {
        // Never fail order submission if Discord fails
      }
    }

    res.status(201).json({
      order: result.order,
      duplicate: result.duplicate,
      message: 'আপনার অর্ডার সফলভাবে গৃহীত হয়েছে!',
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'অর্ডার সম্পন্ন করা যায়নি।' });
  }
});

// ---------- Admin Auth & Initial Owner Provisioning ----------

app.get('/api/admin/auth/status', async (_req, res) => {
  try {
    const status = await needsInitialOwnerClaim();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Auth status error' });
  }
});

app.post('/api/admin/auth/claim-owner', async (req, res) => {
  try {
    const status = await needsInitialOwnerClaim();
    if (!status.needsSetup) {
      res.status(403).json({ error: 'প্রাথমিক ওনার সেটআপ ইতিমধ্যেই সম্পন্ন হয়েছে।' });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (email !== status.ownerEmail.toLowerCase()) {
      res.status(400).json({ error: `ওনার ইমেইল অবশ্যই ${status.ownerEmail} হতে হবে।` });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      return;
    }

    const hash = hashPassword(password);
    const claimed = await claimInitialOwnerPassword(hash);
    if (!claimed) {
      res.status(403).json({ error: 'ইনিশিয়াল ওনার অ্যাকাউন্ট ইতিমধ্যে সেটআপ করা হয়েছে।' });
      return;
    }

    const owner = await getAdminByEmail(email);
    if (!owner) {
      res.status(500).json({ error: 'Owner record missing' });
      return;
    }

    await updateAdminLastLogin(owner.id);
    const token = signSessionToken({ adminId: owner.id, email: owner.email, role: owner.role });
    const { password_hash: _ph, ...safeAdmin } = owner;
    res.status(201).json({ token, admin: safeAdmin });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to claim owner' });
  }
});

app.post('/api/admin/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
      return;
    }

    const admin = await getAdminByEmail(email);
    if (!admin || !admin.is_active) {
      res.status(401).json({ error: 'ভুল ইমেইল অথবা পাসওয়ার্ড।' });
      return;
    }

    const envOverrideOk =
      admin.role === 'OWNER' &&
      email === (process.env.INITIAL_ADMIN_EMAIL?.trim() || 'mdrabbyislamsanny1@gmail.com').toLowerCase() &&
      verifyEnvInitialPassword(password);

    const dbHashOk = verifyPassword(password, admin.password_hash);

    if (!envOverrideOk && !dbHashOk) {
      res.status(401).json({ error: 'ভুল ইমেইল অথবা পাসওয়ার্ড।' });
      return;
    }

    await updateAdminLastLogin(admin.id);
    const token = signSessionToken({ adminId: admin.id, email: admin.email, role: admin.role });
    const { password_hash: _ph, ...safeAdmin } = admin;
    res.json({ token, admin: safeAdmin });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Login failed' });
  }
});

app.get('/api/admin/auth/me', requireAdmin, (req, res) => {
  const { password_hash: _ph, ...safeAdmin } = req.adminUser!;
  res.json({ admin: safeAdmin });
});

app.post('/api/admin/auth/logout', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/admin/auth/change-password', requireAdmin, async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    const admin = req.adminUser!;

    const envOk = admin.role === 'OWNER' && verifyEnvInitialPassword(currentPassword);
    const hashOk = verifyPassword(currentPassword, admin.password_hash);
    if (!envOk && !hashOk) {
      res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।' });
      return;
    }

    await updateAdminPassword(admin.id, hashPassword(newPassword));
    res.json({ ok: true, message: 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।' });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to change password' });
  }
});

app.post('/api/admin/auth/update-profile', requireAdmin, async (req, res) => {
  try {
    const displayName = String(req.body?.displayName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const currentPassword = String(req.body?.currentPassword || '');
    const admin = req.adminUser!;

    if (displayName.length < 2 || !email.includes('@')) {
      res.status(400).json({ error: 'সঠিক নাম এবং ইমেইল প্রদান করুন।' });
      return;
    }

    if (email !== admin.email.toLowerCase()) {
      const envOk = admin.role === 'OWNER' && verifyEnvInitialPassword(currentPassword);
      const hashOk = verifyPassword(currentPassword, admin.password_hash);
      if (!envOk && !hashOk) {
        res.status(401).json({ error: 'ইমেইল পরিবর্তনের জন্য বর্তমান পাসওয়ার্ড দিন।' });
        return;
      }
    }

    const updated = await updateAdminProfile(admin.id, { displayName, email });
    res.json({ admin: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile' });
  }
});

// ---------- Protected Admin Dashboard Routes ----------

app.get('/api/admin/overview', requireAdmin, requirePermission('view_overview'), async (_req, res) => {
  try {
    const metrics = await getOverviewMetrics();
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load overview' });
  }
});

// Products CRUD
app.get('/api/admin/products', requireAdmin, requirePermission('view_overview'), async (_req, res) => {
  try {
    const data = await getAllProductsAdmin();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load products' });
  }
});

app.post('/api/admin/products', requireAdmin, requirePermission('manage_products'), async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name_bn?.trim()) {
      res.status(400).json({ error: 'পণ্যের বাংলা নাম আবশ্যক।' });
      return;
    }
    const product = await createProductAdmin(body);
    res.status(201).json({ product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create product' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, requirePermission('manage_products'), async (req, res) => {
  try {
    const product = await updateProductAdmin(String(req.params.id), req.body || {});
    if (!product) {
      res.status(404).json({ error: 'পণ্য পাওয়া যায়নি।' });
      return;
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update product' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, requirePermission('manage_products'), async (req, res) => {
  try {
    const ok = await deleteProductAdmin(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'পণ্য পাওয়া যায়নি।' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete product' });
  }
});

// Orders Management & CSV Export
app.get('/api/admin/orders', requireAdmin, requirePermission('manage_orders'), async (req, res) => {
  try {
    const orders = await listOrdersAdmin({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      date: typeof req.query.date === 'string' ? req.query.date : undefined,
    });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load orders' });
  }
});

app.get('/api/admin/orders/export/csv', requireAdmin, requirePermission('manage_orders'), async (req, res) => {
  try {
    const orders = await listOrdersAdmin({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
    });
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Order ID',
      'Date',
      'Customer Name',
      'Phone',
      'District',
      'Thana',
      'Address',
      'Delivery Zone',
      'Items',
      'Subtotal',
      'Discount',
      'Delivery Charge',
      'Total',
      'Status',
      'Customer Note',
    ];
    const rows = orders.map((o) => [
      o.order_code,
      o.created_at,
      o.customer_name,
      o.customer_phone,
      o.district,
      o.thana,
      o.full_address,
      o.delivery_zone,
      o.items.map((i) => `${i.product_name} (${i.variant_label}) x${i.quantity}`).join('; '),
      o.subtotal,
      o.discount,
      o.delivery_charge,
      o.total_amount,
      o.status,
      o.customer_note,
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rosh-factory-orders.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'CSV export failed' });
  }
});

app.patch('/api/admin/orders/:id', requireAdmin, requirePermission('manage_orders'), async (req, res) => {
  try {
    const updated = await updateOrderAdmin(
      String(req.params.id),
      req.body || {},
      req.adminUser!.email
    );
    if (!updated) {
      res.status(404).json({ error: 'অর্ডার পাওয়া যায়নি।' });
      return;
    }
    res.json({ order: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update order' });
  }
});

app.delete('/api/admin/orders/:id', requireAdmin, requirePermission('delete_orders'), async (req, res) => {
  try {
    const ok = await deleteOrderAdmin(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'অর্ডার পাওয়া যায়নি।' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete order' });
  }
});

// Customers
app.get('/api/admin/customers', requireAdmin, requirePermission('view_customers'), async (_req, res) => {
  try {
    const customers = await listCustomersAdmin();
    res.json({ customers });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load customers' });
  }
});

// Website Content, Testimonials & FAQs
app.get('/api/admin/content', requireAdmin, requirePermission('view_overview'), async (_req, res) => {
  try {
    const [settings, testimonials, faqs] = await Promise.all([
      getWebsiteSettingsAdmin(),
      listTestimonialsAdmin(),
      listFaqsAdmin(),
    ]);
    res.json({ settings, testimonials, faqs });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load content' });
  }
});

app.put('/api/admin/content/settings', requireAdmin, requirePermission('manage_content'), async (req, res) => {
  try {
    const settings = await updateWebsiteSettingsAdmin(req.body || {});
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update settings' });
  }
});

app.post('/api/admin/content/testimonials', requireAdmin, requirePermission('manage_content'), async (req, res) => {
  try {
    const item = await upsertTestimonialAdmin(req.body || {});
    res.status(201).json({ testimonial: item });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save testimonial' });
  }
});

app.delete('/api/admin/content/testimonials/:id', requireAdmin, requirePermission('manage_content'), async (req, res) => {
  try {
    const ok = await deleteTestimonialAdmin(String(req.params.id));
    res.json({ ok });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete testimonial' });
  }
});

app.post('/api/admin/content/faqs', requireAdmin, requirePermission('manage_content'), async (req, res) => {
  try {
    const item = await upsertFaqAdmin(req.body || {});
    res.status(201).json({ faq: item });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save FAQ' });
  }
});

app.delete('/api/admin/content/faqs/:id', requireAdmin, requirePermission('manage_content'), async (req, res) => {
  try {
    const ok = await deleteFaqAdmin(String(req.params.id));
    res.json({ ok });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete FAQ' });
  }
});

// Media Library
app.get('/api/admin/media', requireAdmin, requirePermission('view_overview'), async (_req, res) => {
  try {
    const media = await listMediaAssetsAdmin();
    res.json({ media });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load media' });
  }
});

app.post('/api/admin/media', requireAdmin, requirePermission('manage_media'), async (req, res) => {
  try {
    const { filename, dataUrl, mimeType } = req.body || {};
    if (!filename || !dataUrl) {
      res.status(400).json({ error: 'ছবির ফাইল ও নাম আবশ্যক।' });
      return;
    }
    const asset = await saveMediaAssetAdmin({
      originalName: String(filename),
      base64Data: String(dataUrl),
      mimeType: String(mimeType || 'image/jpeg'),
    });
    res.status(201).json({ asset });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to upload image' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, requirePermission('manage_media'), async (req, res) => {
  try {
    const ok = await deleteMediaAssetAdmin(String(req.params.id));
    res.json({ ok });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete media' });
  }
});

// Settings & Discord Webhook
app.get('/api/admin/settings', requireAdmin, requirePermission('view_overview'), async (_req, res) => {
  try {
    const [settings, notifications] = await Promise.all([
      getWebsiteSettingsAdmin(),
      getNotificationSettingsAdmin(),
    ]);
    res.json({ settings, notifications });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load settings' });
  }
});

app.put('/api/admin/settings/discord', requireAdmin, requirePermission('manage_settings'), async (req, res) => {
  try {
    const discord_enabled = Boolean(req.body?.discord_enabled);
    const discord_webhook_url = String(req.body?.discord_webhook_url || '').trim();
    const notify_on_new_order = Boolean(req.body?.notify_on_new_order ?? true);

    if (discord_enabled && !isAllowedDiscordWebhookUrl(discord_webhook_url)) {
      res.status(400).json({
        error: 'ডিসকর্ড চালু করতে সঠিক https://discord.com/api/webhooks/... ইউআরএল দিন।',
      });
      return;
    }

    const notifications = await updateNotificationSettingsAdmin({
      discord_enabled,
      discord_webhook_url,
      notify_on_new_order,
    });
    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update Discord settings' });
  }
});

app.post('/api/admin/discord/test', requireAdmin, requirePermission('manage_settings'), async (req, res) => {
  try {
    const saved = await getNotificationSettingsAdmin();
    const webhookUrl = String(req.body?.discord_webhook_url || saved.discord_webhook_url || '').trim();
    const result = await sendDiscordTestNotification(webhookUrl);
    res.status(result.ok ? 200 : 400).json(result);
  } catch (err) {
    res.status(500).json({ ok: false, message: err instanceof Error ? err.message : 'Test failed' });
  }
});

// Team Management & Ownership Transfer (Owner Only)
app.get('/api/admin/team', requireAdmin, requirePermission('view_overview'), async (_req, res) => {
  try {
    const [members, transferLogs] = await Promise.all([
      listTeamMembersAdmin(),
      listOwnershipTransferLogsAdmin(),
    ]);
    res.json({ members, transferLogs });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load team' });
  }
});

app.post('/api/admin/team/invite', requireAdmin, requirePermission('manage_team'), async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const displayName = String(req.body?.displayName || '').trim();
    const role = req.body?.role === 'ADMIN' ? 'ADMIN' : 'MANAGER';
    const password = String(req.body?.password || '');

    if (!email.includes('@') || displayName.length < 2 || password.length < 8) {
      res.status(400).json({ error: 'সঠিক নাম, ইমেইল এবং কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।' });
      return;
    }

    const existing = await getAdminByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'এই ইমেইলে ইতিমধ্যেই একজন অ্যাডমিন যুক্ত আছেন।' });
      return;
    }

    const member = await createTeamMemberAdmin({
      email,
      displayName,
      role,
      passwordHash: hashPassword(password),
    });
    res.status(201).json({ member });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to invite admin' });
  }
});

app.patch('/api/admin/team/:id', requireAdmin, requirePermission('manage_team'), async (req, res) => {
  try {
    const updated = await updateTeamMemberAdmin(String(req.params.id), req.body || {});
    if (!updated) {
      res.status(400).json({ error: 'সদস্য আপডেট করা যায়নি।' });
      return;
    }
    res.json({ member: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update member' });
  }
});

app.delete('/api/admin/team/:id', requireAdmin, requirePermission('manage_team'), async (req, res) => {
  try {
    const ok = await deleteTeamMemberAdmin(String(req.params.id));
    if (!ok) {
      res.status(400).json({ error: 'সদস্য মুছে ফেলা যায়নি।' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to remove member' });
  }
});

app.post('/api/admin/ownership/transfer', requireAdmin, requirePermission('transfer_ownership'), async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const confirmationPhrase = String(req.body?.confirmationPhrase || '').trim();
    const targetEmail = String(req.body?.targetEmail || '').trim().toLowerCase();
    const targetDisplayName = String(req.body?.targetDisplayName || '').trim();
    const targetPassword = String(req.body?.targetPassword || '');
    const previousOwnerAction = req.body?.previousOwnerAction === 'removed' ? 'removed' : 'demoted';
    const note = String(req.body?.note || '').trim();

    const currentOwner = req.adminUser!;
    const envOk = verifyEnvInitialPassword(currentPassword);
    const hashOk = verifyPassword(currentPassword, currentOwner.password_hash);

    if (!envOk && !hashOk) {
      res.status(401).json({ error: 'মালিকানা হস্তান্তরের জন্য বর্তমান ওনার পাসওয়ার্ড সঠিক নয়।' });
      return;
    }
    if (confirmationPhrase !== 'TRANSFER OWNERSHIP') {
      res.status(400).json({ error: 'নিশ্চিত করতে "TRANSFER OWNERSHIP" লিখুন।' });
      return;
    }
    if (!targetEmail.includes('@')) {
      res.status(400).json({ error: 'নতুন ওনারের সঠিক ইমেইল দিন।' });
      return;
    }

    const existingTarget = await getAdminByEmail(targetEmail);
    if (!existingTarget && targetPassword.length < 8) {
      res.status(400).json({ error: 'নতুন ওনারের জন্য কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।' });
      return;
    }

    const result = await transferOwnershipAdmin({
      currentOwnerId: currentOwner.id,
      targetEmail,
      targetDisplayName,
      targetPasswordHash: targetPassword ? hashPassword(targetPassword) : undefined,
      previousOwnerAction,
      note,
    });

    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Ownership transfer failed' });
  }
});

// Clean GitHub & Vercel-ready ZIP Export (excludes secrets, .data, node_modules)
app.get('/api/admin/export-zip', requireAdmin, requirePermission('manage_settings'), async (_req, res) => {
  try {
    const zip = new JSZip();
    const rootFolder = zip.folder('rosh-factory')!;
    const rootDir = process.cwd();
    const excludedDirs = new Set([
      'node_modules',
      'dist',
      '.git',
      '.data',
      '.playwright-cli',
      '.aistudio',
    ]);
    const excludedFiles = new Set(['.env', '.env.local', '.env.production']);

    const addDirectoryToZip = (dirPath: string, zipTarget: JSZip) => {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (excludedDirs.has(entry.name) || excludedFiles.has(entry.name)) continue;
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
          addDirectoryToZip(fullPath, zipTarget.folder(entry.name)!);
        } else if (entry.isFile()) {
          zipTarget.file(entry.name, fs.readFileSync(fullPath));
        }
      }
    };

    addDirectoryToZip(rootDir, rootFolder);
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="rosh-factory.zip"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to build ZIP' });
  }
});

// ---------- Vite / Production Static Fallback ----------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rosh Factory server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
