import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import type { Product, WebsiteSettings } from '../types';
import { api } from '../lib/api';
import { formatBDT } from '../lib/commerce';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { ResilientImage } from '../components/ResilientImage';
import { CheckoutForm } from '../components/CheckoutForm';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([api.getStorefront(), slug ? api.getProductBySlug(slug) : Promise.reject(new Error('Invalid slug'))])
      .then(([sf, prodRes]) => {
        if (!mounted) return;
        setSettings(sf.settings);
        setAllProducts(sf.products);
        setProduct(prodRes.product);
        setSelectedImage(prodRes.product.images[0] || '');
        const defVar =
          prodRes.product.variants.find((v) => v.is_default) || prodRes.product.variants[0];
        setSelectedVariantId(defVar?.id || '');
        document.title = prodRes.product.seo_title || `${prodRes.product.name_bn} | ${sf.settings.brand_name_bn}`;
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'পণ্যটি পাওয়া যায়নি।');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] p-8">
        <div className="max-w-6xl mx-auto h-96 rounded-2xl bg-[#FAF0DF] animate-pulse" />
      </div>
    );
  }

  if (error || !product || !settings) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#56351E]">পণ্যটি পাওয়া যায়নি</h1>
        <p className="text-sm text-[#7A5840] mt-2">{error}</p>
        <Link
          to="/"
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#244D35] text-[#FFF8ED] text-sm font-semibold"
        >
          হোমপেজে ফিরে যান
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants.find((v) => v.is_default) ||
    product.variants[0] ||
    null;

  const regPrice = activeVariant ? activeVariant.regular_price : product.regular_price;
  const salePrice = activeVariant ? activeVariant.sale_price : product.sale_price;
  const hasDiscount = salePrice !== null && salePrice > 0 && salePrice < regPrice;
  const effectivePrice = hasDiscount ? salePrice! : regPrice;
  const stockCount = activeVariant ? activeVariant.stock_quantity : product.stock_quantity;
  const inStock = product.is_available && stockCount > 0;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name_bn,
    description: product.full_description || product.short_description,
    image: product.images,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: effectivePrice,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  const scrollToOrderForm = () => {
    document.getElementById('pdp-checkout')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] text-[#56351E] pb-14 md:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <Header brandNameBn={settings.brand_name_bn} onOrderClick={scrollToOrderForm} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#7A5840] hover:text-[#56351E] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>সকল পণ্যে ফিরে যান</span>
        </button>

        {/* Contiguous PDP Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#E8D9C5] bg-[#FAF0DF]">
              <ResilientImage
                src={selectedImage || product.images[0]}
                alt={product.name_bn}
                eager
                className="w-full h-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      selectedImage === img ? 'border-[#244D35]' : 'border-[#E8D9C5]'
                    }`}
                  >
                    <ResilientImage
                      src={img}
                      alt={`${product.name_bn} ছবি ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase Module Right */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E8D9C5] rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#7A5840] mb-2">
                <span>{product.category_name || 'খেজুরের গুড়'}</span>
                <span aria-hidden="true">·</span>
                <span className={inStock ? 'text-[#244D35] font-semibold' : 'text-red-700 font-semibold'}>
                  {inStock ? `স্টকে আছে (${stockCount}টি)` : 'স্টক শেষ'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#56351E]">{product.name_bn}</h1>
              <p className="text-sm font-serif-en text-[#7A5840] mt-0.5">{product.name_en}</p>

              <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                <span className="text-3xl font-bold text-[#244D35]">
                  {formatBDT(effectivePrice, settings.currency_symbol)}
                </span>
                {hasDiscount && (
                  <span className="text-lg text-[#7A5840]/70 line-through">
                    {formatBDT(regPrice, settings.currency_symbol)}
                  </span>
                )}
              </div>
            </div>

            {product.variants.length > 0 && (
              <div>
                <span className="block text-sm font-semibold text-[#56351E] mb-2">
                  ওজন নির্বাচন করুন
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v) => {
                    const isSelected = activeVariant?.id === v.id;
                    const vp =
                      v.sale_price && v.sale_price > 0 && v.sale_price < v.regular_price
                        ? v.sale_price
                        : v.regular_price;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#244D35] bg-[#244D35] text-[#FFF8ED]'
                            : 'border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] hover:border-[#56351E]/50'
                        }`}
                      >
                        {v.label} — <span className="tabular-nums">{formatBDT(vp, settings.currency_symbol)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-b border-[#E8D9C5] py-4">
              <span className="text-sm font-semibold text-[#56351E]">পরিমাণ</span>
              <div className="inline-flex items-center border border-[#E8D9C5] rounded-lg">
                <button
                  type="button"
                  aria-label="পরিমাণ কমান"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center hover:bg-[#FAF0DF] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  aria-label="পরিমাণ বাড়ান"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, stockCount), q + 1))}
                  className="w-10 h-10 flex items-center justify-center hover:bg-[#FAF0DF] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={scrollToOrderForm}
              className="w-full py-3.5 px-6 rounded-xl bg-[#244D35] hover:bg-[#1B3B28] disabled:opacity-50 text-[#FFF8ED] text-base font-bold transition-colors cursor-pointer"
            >
              এখনই অর্ডার করুন — {formatBDT(effectivePrice * quantity, settings.currency_symbol)}
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#7A5840]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#244D35] shrink-0" />
                <span>সারা বাংলাদেশে হোম ডেলিভারি</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#244D35] shrink-0" />
                <span>পণ্য হাতে পেয়ে মূল্য পরিশোধ</span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8D9C5]">
              <h2 className="text-base font-bold text-[#56351E] mb-2">পণ্যের বিবরণ</h2>
              <p className="text-sm text-[#56351E]/85 leading-relaxed whitespace-pre-line">
                {product.full_description || product.short_description}
              </p>
            </div>
          </div>
        </div>

        {/* Direct Checkout on PDP */}
        <section id="pdp-checkout" className="mt-14 pt-12 border-t border-[#E8D9C5]">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-2xl font-bold text-[#56351E]">সরাসরি অর্ডার করুন</h2>
            <p className="text-sm text-[#7A5840] mt-1">
              আপনার নির্বাচিত {product.name_bn} অর্ডার করতে নিচের ঠিকানা দিন।
            </p>
          </div>
          <CheckoutForm
            products={allProducts}
            settings={settings}
            selectedProductId={product.id}
            selectedVariantId={activeVariant?.id}
            initialQuantity={quantity}
          />
        </section>
      </main>

      <Footer settings={settings} onOrderClick={scrollToOrderForm} />
    </div>
  );
}
