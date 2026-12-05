import { useEffect, useState } from 'react';
import { ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Product, StorefrontPayload } from '../types';
import { api } from '../lib/api';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ResilientImage } from '../components/ResilientImage';
import { ProductCard } from '../components/ProductCard';
import { CheckoutForm } from '../components/CheckoutForm';

interface StorefrontPageProps {
  initialProductId?: string;
  initialVariantId?: string;
  initialQuantity?: number;
  scrollToCheckoutOnMount?: boolean;
}

export function StorefrontPage({
  initialProductId,
  initialVariantId,
  initialQuantity,
  scrollToCheckoutOnMount = false,
}: StorefrontPageProps) {
  const [data, setData] = useState<StorefrontPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [checkoutSelection, setCheckoutSelection] = useState<{
    productId?: string;
    variantId?: string;
    quantity?: number;
  }>({
    productId: initialProductId,
    variantId: initialVariantId,
    quantity: initialQuantity,
  });

  useEffect(() => {
    let mounted = true;
    api
      .getStorefront()
      .then((res) => {
        if (!mounted) return;
        setData(res);
        if (res.faqs.length > 0) setOpenFaqId(res.faqs[0].id);
        if (res.settings.seo_title) document.title = res.settings.seo_title;
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'তথ্য লোড করা যায়নি।');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading && scrollToCheckoutOnMount) {
      setTimeout(() => {
        document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [loading, scrollToCheckoutOnMount]);

  const scrollToCheckout = (product?: Product) => {
    if (product) {
      const defVar = product.variants.find((v) => v.is_default) || product.variants[0];
      setCheckoutSelection({
        productId: product.id,
        variantId: defVar?.id,
        quantity: 1,
      });
    }
    document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] flex flex-col">
        <div className="h-16 border-b border-[#E8D9C5] bg-[#FFF8ED]" />
        <div className="max-w-6xl w-full mx-auto px-4 py-12 space-y-8">
          <div className="h-80 rounded-2xl bg-[#FAF0DF] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-72 rounded-xl bg-[#FAF0DF] animate-pulse" />
            <div className="h-72 rounded-xl bg-[#FAF0DF] animate-pulse" />
            <div className="h-72 rounded-xl bg-[#FAF0DF] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] flex items-center justify-center px-4">
        <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-2xl p-8 max-w-md text-center">
          <h1 className="text-xl font-bold text-[#56351E]">তথ্য লোড করতে সমস্যা হয়েছে</h1>
          <p className="text-sm text-[#7A5840] mt-2">{error || 'দয়া করে পুনরায় চেষ্টা করুন।'}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#244D35] text-[#FFF8ED] text-sm font-semibold cursor-pointer"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    );
  }

  const { settings, categories, products, testimonials, faqs } = data;
  const filteredProducts =
    activeCategory === 'all'
      ? products
      : products.filter((p) => p.category_id === activeCategory);

  const cleanWhatsapp = (settings.whatsapp_number || '8801700000000').replace(/[^0-9]/g, '');

  return (
    <div id="top" className="min-h-screen bg-[#FFF8ED] text-[#56351E] pb-14 md:pb-0">
      <Header brandNameBn={settings.brand_name_bn} onOrderClick={() => scrollToCheckout()} />

      <main>
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#244D35] tracking-wide mb-3">
                {settings.brand_name_bn} · {settings.brand_name_en}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#56351E] leading-[1.2]">
                {settings.hero_headline}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#56351E]/85 leading-relaxed max-w-xl">
                {settings.hero_subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToCheckout()}
                  className="px-6 py-3.5 rounded-xl bg-[#244D35] hover:bg-[#1B3B28] text-[#FFF8ED] text-base font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {settings.hero_primary_cta}
                </button>
                <a
                  href="#products"
                  className="px-6 py-3.5 rounded-xl border border-[#56351E]/30 hover:bg-[#FAF0DF] text-[#56351E] text-base font-semibold transition-colors whitespace-nowrap"
                >
                  {settings.hero_secondary_cta}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-[#E8D9C5] bg-[#FAF0DF]">
                <ResilientImage
                  src={settings.hero_image}
                  alt={settings.hero_headline}
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column Value Strip below Hero Split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-[#E8D9C5] py-5">
            {settings.why_choose_cards.slice(0, 4).map((item, idx) => (
              <div key={idx} className="space-y-1">
                <p className="text-sm font-bold text-[#56351E]">{item.title}</p>
                <p className="text-xs text-[#7A5840] leading-relaxed line-clamp-2">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Product Collection */}
        <section id="products" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#56351E]">
                আমাদের খেজুরের গুড়ের সংগ্রহ
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#7A5840]">
                শীতের তাজা রস থেকে তৈরি খাঁটি ঝোলা, পাটালি, দানাদার ও নলেন গুড়
              </p>
            </div>

            {categories.length > 0 && (
              <div
                role="tablist"
                aria-label="পণ্যের ধরন অনুযায়ী ফিল্টার"
                className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FAF0DF] border border-[#E8D9C5] rounded-lg self-start"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'all'}
                  onClick={() => setActiveCategory('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-[#56351E] text-[#FFF8ED]'
                      : 'text-[#56351E] hover:bg-[#FFF8ED]/70'
                  }`}
                >
                  সকল গুড়
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      activeCategory === cat.id
                        ? 'bg-[#56351E] text-[#FFF8ED]'
                        : 'text-[#56351E] hover:bg-[#FFF8ED]/70'
                    }`}
                  >
                    {cat.name_bn}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-10 text-center text-[#7A5840]">
              এই বিভাগে বর্তমানে কোনো পণ্য তালিকাভুক্ত নেই।
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currencySymbol={settings.currency_symbol}
                  onOrderProduct={(p) => scrollToCheckout(p)}
                />
              ))}
            </div>
          )}
        </section>

        {/* About & Traditional Process */}
        <section id="about" className="bg-[#FAF0DF]/70 border-t border-b border-[#E8D9C5] py-14 sm:py-18">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6">
                <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#E8D9C5] bg-[#FFF8ED]">
                  <ResilientImage
                    src={settings.about_image}
                    alt={settings.about_title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-6 flex flex-col justify-center">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#56351E]">
                  {settings.about_title}
                </h2>
                <p className="mt-4 text-base text-[#56351E]/85 leading-relaxed whitespace-pre-line">
                  {settings.about_story}
                </p>

                <div className="mt-6 pt-6 border-t border-[#E8D9C5] grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {settings.why_choose_cards.map((card, i) => (
                    <div key={i} className="bg-[#FFF8ED] border border-[#E8D9C5] rounded-xl p-4">
                      <h3 className="text-sm font-bold text-[#244D35]">{card.title}</h3>
                      <p className="mt-1 text-xs text-[#7A5840] leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Traditional Process Steps */}
            <div id="process">
              <div className="max-w-2xl mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#56351E]">
                  {settings.process_title}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#7A5840]">
                  {settings.process_subtitle}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {settings.process_steps.map((st, idx) => (
                  <div
                    key={idx}
                    className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-5 flex flex-col"
                  >
                    <span className="font-mono-tabular text-sm font-bold text-[#D6A64F]">
                      {st.step}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-[#56351E]">{st.title}</h3>
                    <p className="mt-1.5 text-sm text-[#7A5840] leading-relaxed">
                      {st.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Customer Testimonials */}
        {testimonials.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#56351E]">
                গ্রাহকদের অভিজ্ঞতা ও মতামত
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#7A5840]">
                সারা দেশের গুড়প্রেমী পরিবারগুলোর ভালোবাসা
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {testimonials.map((t) => (
                <article
                  key={t.id}
                  className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-medium text-[#D6A64F] tracking-wide mb-2">
                      {'★'.repeat(Math.min(5, Math.max(1, t.rating)))}
                    </p>
                    <p className="text-sm text-[#56351E]/90 leading-relaxed">“{t.quote}”</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E8D9C5]/70">
                    <p className="text-sm font-bold text-[#56351E]">{t.customer_name}</p>
                    <p className="text-xs text-[#7A5840]">
                      {[t.customer_location, t.product_name].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Quick Order & Checkout Section */}
        <section id="checkout" className="bg-[#FAF0DF]/70 border-t border-b border-[#E8D9C5] py-14 sm:py-18">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#56351E]">
                অর্ডার করতে নিচের ফর্মটি পূরণ করুন
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#7A5840]">
                কোনো অ্যাকাউন্ট খোলার ঝামেলা ছাড়াই মাত্র ১ মিনিটে অর্ডার নিশ্চিত করুন।
              </p>
            </div>
            <CheckoutForm
              products={products}
              settings={settings}
              selectedProductId={checkoutSelection.productId}
              selectedVariantId={checkoutSelection.variantId}
              initialQuantity={checkoutSelection.quantity}
            />
          </div>
        </section>

        {/* FAQ & Contact */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Expandable FAQ */}
          <div id="faq" className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-[#56351E] mb-6">সাধারণ প্রশ্নোত্তর</h2>
            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#56351E] hover:bg-[#FAF0DF]/40 transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-base">{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#7A5840] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[#7A5840] leading-relaxed border-t border-[#E8D9C5]/60 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contact Information */}
          <div id="contact" className="lg:col-span-5">
            <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-[#56351E]">সরাসরি যোগাযোগ করুন</h2>
                <p className="mt-1 text-sm text-[#7A5840]">
                  পাইকারি বা যেকোনো তথ্যের জন্য আমাদের সাথে কথা বলুন।
                </p>
              </div>

              <div className="space-y-3.5 text-sm">
                <a
                  href={`tel:${settings.business_phone}`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-[#FFF8ED] border border-[#E8D9C5] hover:border-[#244D35] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#244D35] shrink-0" />
                  <div>
                    <p className="text-xs text-[#7A5840]">ফোন কল</p>
                    <p className="font-semibold text-[#56351E] tabular-nums">
                      {settings.business_phone}
                    </p>
                  </div>
                </a>

                <a
                  href={`https://wa.me/${cleanWhatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg bg-[#FFF8ED] border border-[#E8D9C5] hover:border-[#244D35] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#244D35] shrink-0" />
                  <div>
                    <p className="text-xs text-[#7A5840]">হোয়াটসঅ্যাপ</p>
                    <p className="font-semibold text-[#56351E] tabular-nums">
                      +{cleanWhatsapp}
                    </p>
                  </div>
                </a>

                {settings.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg bg-[#FFF8ED] border border-[#E8D9C5] hover:border-[#244D35] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#244D35] shrink-0" />
                    <div>
                      <p className="text-xs text-[#7A5840]">ফেসবুক পেজ</p>
                      <p className="font-semibold text-[#56351E] truncate max-w-[240px]">
                        Rosh Factory — রস ফ্যাক্টরি
                      </p>
                    </div>
                  </a>
                )}

                <div className="flex items-start gap-3 p-3 rounded-lg bg-[#FFF8ED] border border-[#E8D9C5]">
                  <MapPin className="w-4 h-4 text-[#244D35] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#7A5840]">ঠিকানা</p>
                    <p className="font-medium text-[#56351E]">{settings.business_address}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer settings={settings} onOrderClick={() => scrollToCheckout()} />
    </div>
  );
}
