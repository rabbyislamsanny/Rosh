import type { Order } from '../src/types';

export function isAllowedDiscordWebhookUrl(rawUrl: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  try {
    const url = new URL(rawUrl.trim());
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    const validHosts = ['discord.com', 'discordapp.com', 'ptb.discord.com', 'canary.discord.com'];
    if (!validHosts.includes(host)) return false;
    return url.pathname.startsWith('/api/webhooks/');
  } catch {
    return false;
  }
}

export async function sendDiscordOrderNotification(
  webhookUrl: string,
  order: Order,
  currencySymbol: string = '৳'
): Promise<{ sent: boolean; error?: string }> {
  if (!isAllowedDiscordWebhookUrl(webhookUrl)) {
    return { sent: false, error: 'Invalid Discord webhook URL' };
  }

  const firstItem = order.items[0];
  const productSummary = order.items
    .map((item) => `${item.product_name} (${item.variant_label}) × ${item.quantity}`)
    .join('\n');

  const zoneLabel = order.delivery_zone === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka';

  const embed = {
    title: `নতুন অর্ডার — ${order.order_code}`,
    color: 0x244d35,
    fields: [
      { name: 'Order ID', value: order.order_code, inline: true },
      { name: 'Customer Name', value: order.customer_name, inline: true },
      { name: 'Phone', value: order.customer_phone, inline: true },
      { name: 'Product', value: firstItem?.product_name || 'Khejur Gur', inline: true },
      { name: 'Weight', value: firstItem?.variant_label || '-', inline: true },
      { name: 'Quantity', value: String(firstItem?.quantity || 1), inline: true },
      {
        name: 'Delivery Address',
        value: `${order.full_address}\n${order.thana}, ${order.district} (${zoneLabel})`,
        inline: false,
      },
      { name: 'Items', value: productSummary || '-', inline: false },
      { name: 'Subtotal', value: `${currencySymbol} ${order.subtotal}`, inline: true },
      { name: 'Delivery Fee', value: `${currencySymbol} ${order.delivery_charge}`, inline: true },
      { name: 'Total', value: `${currencySymbol} ${order.total_amount}`, inline: true },
    ],
    footer: { text: 'Rosh Factory (রস ফ্যাক্টরি) — Order Notification' },
    timestamp: order.created_at,
  };

  try {
    const response = await fetch(webhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Rosh Factory Orders',
        embeds: [embed],
      }),
    });
    if (!response.ok) {
      return { sent: false, error: `Discord responded with HTTP ${response.status}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function sendDiscordTestNotification(
  webhookUrl: string
): Promise<{ ok: boolean; message: string }> {
  if (!isAllowedDiscordWebhookUrl(webhookUrl)) {
    return {
      ok: false,
      message: 'অনুগ্রহ করে একটি সঠিক https://discord.com/api/webhooks/... লিংক দিন।',
    };
  }

  try {
    const response = await fetch(webhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Rosh Factory Orders',
        embeds: [
          {
            title: 'Rosh Factory — টেস্ট নোটিফিকেশন সফল',
            description: 'আপনার ডিসকর্ড ওয়েববুক সঠিকভাবে সংযুক্ত হয়েছে। নতুন অর্ডার এলে এখানে নোটিফিকেশন পাবেন।',
            color: 0xd6a64f,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!response.ok) {
      return { ok: false, message: `Discord HTTP ${response.status} ত্রুটি দিয়েছে।` };
    }
    return { ok: true, message: 'ডিসকর্ডে টেস্ট নোটিফিকেশন সফলভাবে পাঠানো হয়েছে!' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'ডিসকর্ডে সংযোগ করা যায়নি।',
    };
  }
}
