import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { FaqItem, Testimonial, WebsiteSettings } from '../../types';
import { api } from '../../lib/api';

export function AdminContentTab({
  canEdit,
  onSettingsUpdated,
}: {
  canEdit: boolean;
  onSettingsUpdated: (s: WebsiteSettings) => void;
}) {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // New Testimonial state
  const [revName, setRevName] = useState('');
  const [revLoc, setRevLoc] = useState('');
  const [revProd, setRevProd] = useState('পাটালি খেজুরের গুড়');
  const [revQuote, setRevQuote] = useState('');

  // New FAQ state
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');

  const loadContent = async () => {
    setLoading(true);
    try {
      const res = await api.getContent();
      setSettings(res.settings);
      setTestimonials(res.testimonials);
      setFaqs(res.faqs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadContent();
  }, []);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings || !canEdit || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await api.updateSettings(settings);
      setSettings(res.settings);
      onSettingsUpdated(res.settings);
      setNotice('ওয়েবসাইটের কন্টেন্ট সফলভাবে সংরক্ষণ হয়েছে।');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revQuote.trim()) return;
    await api.saveTestimonial({
      customer_name: revName.trim(),
      customer_location: revLoc.trim(),
      product_name: revProd.trim(),
      quote: revQuote.trim(),
      rating: 5,
      is_active: true,
      display_order: testimonials.length + 1,
    });
    setRevName('');
    setRevLoc('');
    setRevQuote('');
    await loadContent();
  };

  const handleDeleteTestimonial = async (id: string) => {
    await api.deleteTestimonial(id);
    await loadContent();
  };

  const handleAddFaq = async (e: FormEvent) => {
    e.preventDefault();
    if (!faqQ.trim() || !faqA.trim()) return;
    await api.saveFaq({
      question: faqQ.trim(),
      answer: faqA.trim(),
      display_order: faqs.length + 1,
      is_active: true,
    });
    setFaqQ('');
    setFaqA('');
    await loadContent();
  };

  const handleDeleteFaq = async (id: string) => {
    await api.deleteFaq(id);
    await loadContent();
  };

  if (loading || !settings) {
    return <div className="text-sm text-[#7A5840] py-8">ওয়েবসাইট কন্টেন্ট লোড হচ্ছে...</div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-[#56351E]">ওয়েবসাইট কন্টেন্ট ম্যানেজমেন্ট</h2>
        <p className="text-sm text-[#7A5840]">হিরো সেকশন, গল্প, ফিচার কার্ড, রিভিউ, প্রশ্নোত্তর ও ফুটার এখান থেকে পরিবর্তন করুন</p>
      </div>

      {notice && (
        <div className="bg-[#244D35]/10 border border-[#244D35]/30 text-[#244D35] text-sm rounded-lg px-4 py-2.5">
          {notice}
        </div>
      )}

      {/* Hero, About, Footer Editor */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-[#E8D9C5] rounded-xl p-6 space-y-5 text-sm">
        <h3 className="text-base font-bold text-[#56351E] border-b border-[#E8D9C5] pb-2">
          হিরো, অ্যাবাউট ও ফুটার কন্টেন্ট
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">হিরো শিরোনাম (Headline)</label>
            <input
              value={settings.hero_headline}
              onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">হিরো ব্যানার ছবি ইউআরএল</label>
            <input
              value={settings.hero_image}
              onChange={(e) => setSettings({ ...settings, hero_image: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#56351E] mb-1">হিরো সাবটাইটেল</label>
          <textarea
            rows={2}
            value={settings.hero_subtitle}
            onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
            className="w-full p-3 rounded-lg border border-[#E8D9C5]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">আমাদের গল্প শিরোনাম</label>
            <input
              value={settings.about_title}
              onChange={(e) => setSettings({ ...settings, about_title: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">আমাদের গল্প ছবি ইউআরএল</label>
            <input
              value={settings.about_image}
              onChange={(e) => setSettings({ ...settings, about_image: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#56351E] mb-1">আমাদের গল্প বিবরণ</label>
          <textarea
            rows={3}
            value={settings.about_story}
            onChange={(e) => setSettings({ ...settings, about_story: e.target.value })}
            className="w-full p-3 rounded-lg border border-[#E8D9C5]"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-[#E8D9C5]">
          <p className="text-xs font-bold text-[#56351E]">কেন বেছে নেবেন (৪টি ফিচার কার্ড)</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {settings.why_choose_cards.map((card, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-[#FAF0DF]/50 border border-[#E8D9C5] space-y-2">
                <input
                  value={card.title}
                  onChange={(e) => {
                    const next = [...settings.why_choose_cards];
                    next[idx] = { ...card, title: e.target.value };
                    setSettings({ ...settings, why_choose_cards: next });
                  }}
                  className="w-full h-9 px-2.5 rounded border border-[#E8D9C5] bg-white text-xs font-semibold"
                />
                <textarea
                  rows={2}
                  value={card.description}
                  onChange={(e) => {
                    const next = [...settings.why_choose_cards];
                    next[idx] = { ...card, description: e.target.value };
                    setSettings({ ...settings, why_choose_cards: next });
                  }}
                  className="w-full p-2 rounded border border-[#E8D9C5] bg-white text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8D9C5]">
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">ফুটার বিবরণ</label>
            <input
              value={settings.footer_description}
              onChange={(e) => setSettings({ ...settings, footer_description: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#56351E] mb-1">কপিরাইট টেক্সট</label>
            <input
              value={settings.copyright_text}
              onChange={(e) => setSettings({ ...settings, copyright_text: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
            />
          </div>
        </div>

        {canEdit && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'কন্টেন্ট সংরক্ষণ করুন'}
            </button>
          </div>
        )}
      </form>

      {/* Testimonials Manager */}
      <div className="bg-white border border-[#E8D9C5] rounded-xl p-6 space-y-4">
        <h3 className="text-base font-bold text-[#56351E]">গ্রাহকদের রিভিউ (Testimonials)</h3>
        <div className="space-y-2.5">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="flex items-start justify-between gap-4 p-3 rounded-lg bg-[#FFF8ED] border border-[#E8D9C5] text-sm"
            >
              <div>
                <p className="font-semibold text-[#56351E]">
                  {t.customer_name} <span className="text-xs text-[#7A5840]">({t.customer_location})</span>
                </p>
                <p className="text-xs text-[#56351E]/85 mt-1">“{t.quote}”</p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => handleDeleteTestimonial(t.id)}
                  className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {canEdit && (
          <form onSubmit={handleAddTestimonial} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E8D9C5]">
            <input
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="গ্রাহকের নাম"
              className="h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
            />
            <input
              value={revLoc}
              onChange={(e) => setRevLoc(e.target.value)}
              placeholder="এলাকা (যেমন: মিরপুর, ঢাকা)"
              className="h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
            />
            <input
              value={revProd}
              onChange={(e) => setRevProd(e.target.value)}
              placeholder="পণ্যের নাম"
              className="h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
            />
            <button
              type="submit"
              className="h-9 px-3 rounded-lg bg-[#56351E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>রিভিউ যোগ করুন</span>
            </button>
            <input
              required
              value={revQuote}
              onChange={(e) => setRevQuote(e.target.value)}
              placeholder="গ্রাহকের মতামত লিখুন..."
              className="sm:col-span-4 h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
            />
          </form>
        )}
      </div>

      {/* FAQs Manager */}
      <div className="bg-white border border-[#E8D9C5] rounded-xl p-6 space-y-4">
        <h3 className="text-base font-bold text-[#56351E]">সাধারণ প্রশ্নোত্তর (FAQ)</h3>
        <div className="space-y-2.5">
          {faqs.map((f) => (
            <div
              key={f.id}
              className="flex items-start justify-between gap-4 p-3 rounded-lg bg-[#FFF8ED] border border-[#E8D9C5] text-sm"
            >
              <div>
                <p className="font-semibold text-[#56351E]">{f.question}</p>
                <p className="text-xs text-[#7A5840] mt-1">{f.answer}</p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => handleDeleteFaq(f.id)}
                  className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {canEdit && (
          <form onSubmit={handleAddFaq} className="space-y-2.5 pt-3 border-t border-[#E8D9C5]">
            <input
              required
              value={faqQ}
              onChange={(e) => setFaqQ(e.target.value)}
              placeholder="নতুন প্রশ্ন লিখুন..."
              className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
            />
            <div className="flex gap-2">
              <input
                required
                value={faqA}
                onChange={(e) => setFaqA(e.target.value)}
                placeholder="প্রশ্নের উত্তর লিখুন..."
                className="flex-1 h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#56351E] text-white text-xs font-semibold cursor-pointer"
              >
                যোগ করুন
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
