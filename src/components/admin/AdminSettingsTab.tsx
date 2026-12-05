import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Download, Send } from 'lucide-react';
import type { NotificationSettings, WebsiteSettings } from '../../types';
import { api } from '../../lib/api';

export function AdminSettingsTab({
  canEdit,
  onSettingsUpdated,
}: {
  canEdit: boolean;
  onSettingsUpdated: (s: WebsiteSettings) => void;
}) {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [notif, setNotif] = useState<NotificationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingDiscord, setTestingDiscord] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAdminSettings()
      .then((res) => {
        setSettings(res.settings);
        setNotif(res.notifications);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'সেটিংস লোড করা যায়নি'))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveBusiness = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings || !canEdit || saving) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await api.updateSettings(settings);
      setSettings(res.settings);
      onSettingsUpdated(res.settings);
      setNotice('ব্যবসায়িক ও ডেলিভারি সেটিংস সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDiscord = async (e: FormEvent) => {
    e.preventDefault();
    if (!notif || !canEdit) return;
    setNotice(null);
    setError(null);
    try {
      const res = await api.updateDiscordSettings({
        discord_enabled: notif.discord_enabled,
        discord_webhook_url: notif.discord_webhook_url,
        notify_on_new_order: notif.notify_on_new_order,
      });
      setNotif(res.notifications);
      setNotice('ডিসকর্ড নোটিফিকেশন সেটিংস সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ডিসকর্ড সেটিংস সেভ করা যায়নি');
    }
  };

  const handleTestDiscord = async () => {
    if (!notif) return;
    setTestingDiscord(true);
    setNotice(null);
    setError(null);
    try {
      const res = await api.testDiscordWebhook(notif.discord_webhook_url);
      if (res.ok) setNotice(res.message);
      else setError(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'টেস্ট পাঠানো যায়নি');
    } finally {
      setTestingDiscord(false);
    }
  };

  if (loading || !settings || !notif) {
    return <div className="text-sm text-[#7A5840] py-8">সেটিংস লোড হচ্ছে...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#56351E]">ডেলিভারি, ব্যবসা ও ডিসকর্ড সেটিংস</h2>
          <p className="text-sm text-[#7A5840]">ডেলিভারি চার্জ, যোগাযোগ তথ্য, SEO এবং ডিসকর্ড অর্ডার অ্যালার্ট</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => api.downloadProjectZip()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E8D9C5] bg-white hover:bg-[#FAF0DF] text-xs font-semibold text-[#56351E] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>GitHub/Vercel প্রজেক্ট ZIP ডাউনলোড</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="bg-[#244D35]/10 border border-[#244D35]/30 text-[#244D35] text-sm rounded-lg px-4 py-2.5">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {/* Delivery & Business Settings */}
      <form onSubmit={handleSaveBusiness} className="bg-white border border-[#E8D9C5] rounded-xl p-6 space-y-5 text-sm">
        <h3 className="text-base font-bold text-[#56351E] border-b border-[#E8D9C5] pb-2">
          ডেলিভারি চার্জ ও যোগাযোগের তথ্য
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ঢাকার ভেতরে ডেলিভারি (৳)</label>
            <input
              type="number"
              value={settings.dhaka_delivery_charge}
              onChange={(e) =>
                setSettings({ ...settings, dhaka_delivery_charge: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ঢাকার বাইরে ডেলিভারি (৳)</label>
            <input
              type="number"
              value={settings.outside_dhaka_delivery_charge}
              onChange={(e) =>
                setSettings({ ...settings, outside_dhaka_delivery_charge: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ফ্রি ডেলিভারি সীমা (৳)</label>
            <input
              type="number"
              value={settings.free_delivery_threshold}
              onChange={(e) =>
                setSettings({ ...settings, free_delivery_threshold: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ন্যূনতম অর্ডার (৳)</label>
            <input
              type="number"
              value={settings.min_order_amount}
              onChange={(e) =>
                setSettings({ ...settings, min_order_amount: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ফোন নম্বর</label>
            <input
              value={settings.business_phone}
              onChange={(e) => setSettings({ ...settings, business_phone: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">হোয়াটসঅ্যাপ নম্বর (কোডসহ)</label>
            <input
              value={settings.whatsapp_number}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ফেসবুক পেজ ইউআরএল</label>
            <input
              value={settings.facebook_url}
              onChange={(e) => setSettings({ ...settings, facebook_url: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ইনস্টাগ্রাম ইউআরএল</label>
            <input
              value={settings.instagram_url}
              onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#56351E] mb-1">ব্যবসার ঠিকানা</label>
          <input
            value={settings.business_address}
            onChange={(e) => setSettings({ ...settings, business_address: e.target.value })}
            className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8D9C5]">
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">SEO টাইটেল</label>
            <input
              value={settings.seo_title}
              onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">SEO কীওয়ার্ড</label>
            <input
              value={settings.seo_keywords}
              onChange={(e) => setSettings({ ...settings, seo_keywords: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#56351E] mb-1">SEO মেটা বিবরণ</label>
          <textarea
            rows={2}
            value={settings.seo_description}
            onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })}
            className="w-full p-3 rounded-lg border border-[#E8D9C5]"
          />
        </div>

        {canEdit && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}
            </button>
          </div>
        )}
      </form>

      {/* Discord Integration */}
      <form onSubmit={handleSaveDiscord} className="bg-white border border-[#E8D9C5] rounded-xl p-6 space-y-4 text-sm">
        <div className="flex items-center gap-2 border-b border-[#E8D9C5] pb-2">
          <Bell className="w-4 h-4 text-[#244D35]" />
          <h3 className="text-base font-bold text-[#56351E]">ডিসকর্ড অর্ডার নোটিফিকেশন</h3>
        </div>

        <p className="text-xs text-[#7A5840]">
          নতুন অর্ডার আসার সাথে সাথে আপনার ডিসকর্ড চ্যানেলে অর্ডার আইডি, গ্রাহকের তথ্য এবং পণ্যের বিবরণ পাঠানো হবে।
        </p>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#56351E] cursor-pointer">
            <input
              type="checkbox"
              checked={notif.discord_enabled}
              onChange={(e) => setNotif({ ...notif, discord_enabled: e.target.checked })}
            />
            <span>ডিসকর্ড নোটিফিকেশন চালু করুন</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#56351E] mb-1">Discord Webhook URL</label>
          <input
            type="url"
            value={notif.discord_webhook_url}
            onChange={(e) => setNotif({ ...notif, discord_webhook_url: e.target.value })}
            placeholder="https://discord.com/api/webhooks/..."
            className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] font-mono text-xs"
          />
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#244D35] text-white text-xs font-semibold cursor-pointer"
            >
              ওয়েববুক সংরক্ষণ করুন
            </button>
            <button
              type="button"
              disabled={testingDiscord}
              onClick={handleTestDiscord}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E8D9C5] text-xs font-semibold text-[#56351E] hover:bg-[#FAF0DF] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testingDiscord ? 'পাঠানো হচ্ছে...' : 'টেস্ট নোটিফিকেশন পাঠান'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
