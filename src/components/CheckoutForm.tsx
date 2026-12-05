import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import type { DeliveryZone, Order, Product, WebsiteSettings } from '../types';
import { calculateOrderPricing, formatBDT, validateCheckoutPayload } from '../lib/commerce';
import { api } from '../lib/api';

interface CheckoutFormProps {
  products: Product[];
  settings: WebsiteSettings;
  selectedProductId?: string;
  selectedVariantId?: string;
  initialQuantity?: number;
}

const POPULAR_DISTRICTS = [
  'ঢাকা',
  'গাজীপুর',
  'নারায়ণগঞ্জ',
  'চট্টগ্রাম',
  'সিলেট',
  'রাজশাহী',
  'খুলনা',
  'যশোর',
  'কুমিল্লা',
  'বগুড়া',
  'রংপুর',
  'বরিশাল',
  'ময়মনসিংহ',
];

export function CheckoutForm({
  products,
  settings,
  selectedProductId,
  selectedVariantId,
  initialQuantity = 1,
}: CheckoutFormProps) {
  const availableProducts = useMemo(
    () => products.filter((p) => p.is_available),
    [products]
  );

  const [productId, setProductId] = useState<string>(
    selectedProductId || availableProducts[0]?.id || ''
  );
  const [variantId, setVariantId] = useState<string>(selectedVariantId || '');
  const [quantity, setQuantity] = useState<number>(initialQuantity);
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('inside_dhaka');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [district, setDistrict] = useState('ঢাকা');
  const [thana, setThana] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [clientRequestId, setClientRequestId] = useState<string>(() =>
    crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}`
  );

  useEffect(() => {
    if (selectedProductId) {
      setProductId(selectedProductId);
      const found = availableProducts.find((p) => p.id === selectedProductId);
      if (found) {
        const nextVar =
          (selectedVariantId && found.variants.find((v) => v.id === selectedVariantId)) ||
          found.variants.find((v) => v.is_default) ||
          found.variants[0];
        setVariantId(nextVar?.id || '');
      }
    }
  }, [selectedProductId, selectedVariantId, availableProducts]);

  useEffect(() => {
    if (initialQuantity > 0) setQuantity(initialQuantity);
  }, [initialQuantity]);

  const activeProduct = useMemo(
    () => availableProducts.find((p) => p.id === productId) || availableProducts[0] || null,
    [availableProducts, productId]
  );

  const activeVariant = useMemo(() => {
    if (!activeProduct) return null;
    return (
      activeProduct.variants.find((v) => v.id === variantId) ||
      activeProduct.variants.find((v) => v.is_default) ||
      activeProduct.variants[0] ||
      null
    );
  }, [activeProduct, variantId]);

  useEffect(() => {
    if (activeProduct && (!variantId || !activeProduct.variants.some((v) => v.id === variantId))) {
      const def = activeProduct.variants.find((v) => v.is_default) || activeProduct.variants[0];
      setVariantId(def?.id || '');
    }
  }, [activeProduct, variantId]);

  const pricing = useMemo(() => {
    const reg = activeVariant ? activeVariant.regular_price : activeProduct?.regular_price || 0;
    const sale = activeVariant ? activeVariant.sale_price : activeProduct?.sale_price ?? null;
    return calculateOrderPricing({
      regularUnitPrice: reg,
      saleUnitPrice: sale,
      quantity,
      deliveryZone,
      dhakaCharge: settings.dhaka_delivery_charge,
      outsideDhakaCharge: settings.outside_dhaka_delivery_charge,
      freeDeliveryThreshold: settings.free_delivery_threshold,
      minOrderAmount: settings.min_order_amount,
    });
  }, [activeProduct, activeVariant, quantity, deliveryZone, settings]);

  const maxStock = activeVariant
    ? activeVariant.stock_quantity
    : activeProduct?.stock_quantity || 0;

  const handleProductChange = (newProdId: string) => {
    setProductId(newProdId);
    const nextProd = availableProducts.find((p) => p.id === newProdId);
    const defVar = nextProd?.variants.find((v) => v.is_default) || nextProd?.variants[0];
    setVariantId(defVar?.id || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    const check = validateCheckoutPayload({
      customerName,
      customerPhone,
      district,
      thana,
      fullAddress,
      productId: activeProduct?.id || '',
      variantId: activeVariant?.id,
      quantity,
      deliveryZone,
    });

    if (!check.valid) {
      setFieldErrors(check.errors);
      setSubmitError('অনুগ্রহ করে লাল চিহ্নিত ঘরগুলো সঠিকভাবে পূরণ করুন।');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await api.createOrder({
        customerName: customerName.trim(),
        customerPhone: check.normalizedPhone,
        district: district.trim(),
        thana: thana.trim(),
        fullAddress: fullAddress.trim(),
        productId: activeProduct!.id,
        variantId: activeVariant?.id,
        quantity,
        deliveryZone,
        customerNote: customerNote.trim(),
        clientRequestId,
      });

      setConfirmedOrder(res.order);
      setClientRequestId(crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}`);
    } catch (err) {
      const eObj = err as Error & { fieldErrors?: Record<string, string> };
      if (eObj.fieldErrors) setFieldErrors(eObj.fieldErrors);
      setSubmitError(eObj.message || 'অর্ডার জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForNewOrder = () => {
    setConfirmedOrder(null);
    setCustomerNote('');
    setFieldErrors({});
    setSubmitError(null);
    setQuantity(1);
    setClientRequestId(crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}`);
  };

  if (confirmedOrder) {
    return (
      <div
        className="bg-[#FFFFFF] border border-[#244D35]/30 rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto shadow-sm"
        data-testid="order-confirmation"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-[#244D35]/10 text-[#244D35] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#244D35]">অর্ডার সফলভাবে সম্পন্ন হয়েছে</p>
            <h3 className="text-2xl font-bold text-[#56351E] mt-0.5">
              ধন্যবাদ, {confirmedOrder.customer_name}!
            </h3>
            <p className="text-sm text-[#7A5840] mt-1">
              আপনার অর্ডারটি আমরা পেয়েছি। আমাদের প্রতিনিধি শীঘ্রই ফোনে নিশ্চিত করবেন।
            </p>
          </div>
        </div>

        <div className="mt-6 bg-[#FAF0DF] border border-[#E8D9C5] rounded-xl p-4 sm:p-5 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8D9C5]">
            <span className="text-[#7A5840]">অর্ডার আইডি (Order ID)</span>
            <span className="font-mono-tabular text-base font-bold text-[#56351E]" data-testid="confirmed-order-code">
              {confirmedOrder.order_code}
            </span>
          </div>
          {confirmedOrder.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2">
              <span className="text-[#56351E]">
                {item.product_name} ({item.variant_label}) × {item.quantity}
              </span>
              <span className="font-semibold tabular-nums text-[#56351E]">
                {formatBDT(item.line_total, settings.currency_symbol)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between text-[#7A5840]">
            <span>ডেলিভারি চার্জ</span>
            <span className="tabular-nums">
              {confirmedOrder.delivery_charge === 0
                ? 'ফ্রি'
                : formatBDT(confirmedOrder.delivery_charge, settings.currency_symbol)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[#E8D9C5] text-base font-bold text-[#244D35]">
            <span>সর্বমোট প্রদেয় (Cash on Delivery)</span>
            <span className="tabular-nums">
              {formatBDT(confirmedOrder.total_amount, settings.currency_symbol)}
            </span>
          </div>
          <p className="text-xs text-[#7A5840] pt-1">
            ঠিকানা: {confirmedOrder.full_address}, {confirmedOrder.thana}, {confirmedOrder.district} · মোবাইল:{' '}
            {confirmedOrder.customer_phone}
          </p>
        </div>

        <button
          type="button"
          onClick={resetForNewOrder}
          className="mt-6 w-full sm:w-auto px-6 py-3 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] text-sm font-semibold text-[#FFF8ED] transition-colors cursor-pointer"
        >
          আরেকটি অর্ডার করুন
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-2xl p-5 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8"
    >
      {/* Left Column: Customer Delivery Details */}
      <div className="lg:col-span-7 space-y-5">
        <div>
          <h3 className="text-xl font-bold text-[#56351E]">ডেলিভারি তথ্য দিন</h3>
          <p className="text-sm text-[#7A5840] mt-1">
            সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে টাকা পরিশোধ)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="checkout-name" className="block text-sm font-medium text-[#56351E] mb-1.5">
              আপনার নাম <span className="text-red-600">*</span>
            </label>
            <input
              id="checkout-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="যেমন: মো. রাফিউজ্জামান"
              className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] text-sm focus:outline-none focus:border-[#244D35] focus:ring-2 focus:ring-[#244D35]/15"
            />
            {fieldErrors.customerName && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.customerName}</p>
            )}
          </div>

          <div>
            <label htmlFor="checkout-phone" className="block text-sm font-medium text-[#56351E] mb-1.5">
              মোবাইল নম্বর <span className="text-red-600">*</span>
            </label>
            <input
              id="checkout-phone"
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] text-sm tabular-nums focus:outline-none focus:border-[#244D35] focus:ring-2 focus:ring-[#244D35]/15"
            />
            {fieldErrors.customerPhone && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.customerPhone}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="checkout-district" className="block text-sm font-medium text-[#56351E] mb-1.5">
              জেলা <span className="text-red-600">*</span>
            </label>
            <input
              id="checkout-district"
              type="text"
              list="bd-districts"
              required
              value={district}
              onChange={(e) => {
                const val = e.target.value;
                setDistrict(val);
                if (val.trim() === 'ঢাকা' || val.trim().toLowerCase() === 'dhaka') {
                  setDeliveryZone('inside_dhaka');
                }
              }}
              placeholder="জেলার নাম লিখুন"
              className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] text-sm focus:outline-none focus:border-[#244D35] focus:ring-2 focus:ring-[#244D35]/15"
            />
            <datalist id="bd-districts">
              {POPULAR_DISTRICTS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
            {fieldErrors.district && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.district}</p>
            )}
          </div>

          <div>
            <label htmlFor="checkout-thana" className="block text-sm font-medium text-[#56351E] mb-1.5">
              থানা / এলাকা <span className="text-red-600">*</span>
            </label>
            <input
              id="checkout-thana"
              type="text"
              required
              value={thana}
              onChange={(e) => setThana(e.target.value)}
              placeholder="যেমন: ধানমন্ডি / উত্তরা"
              className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] text-sm focus:outline-none focus:border-[#244D35] focus:ring-2 focus:ring-[#244D35]/15"
            />
            {fieldErrors.thana && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.thana}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="checkout-address" className="block text-sm font-medium text-[#56351E] mb-1.5">
            সম্পূর্ণ ঠিকানা <span className="text-red-600">*</span>
          </label>
          <textarea
            id="checkout-address"
            rows={2}
            required
            value={fullAddress}
            onChange={(e) => setFullAddress(e.target.value)}
            placeholder="বাসা নং, রোড নং, মহল্লা বা ডেলিভারির স্পষ্ট ঠিকানা"
            className="w-full p-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] text-sm focus:outline-none focus:border-[#244D35] focus:ring-2 focus:ring-[#244D35]/15"
          />
          {fieldErrors.fullAddress && (
            <p className="mt-1 text-xs text-red-700">{fieldErrors.fullAddress}</p>
          )}
        </div>

        <div>
          <span className="block text-sm font-medium text-[#56351E] mb-2">
            ডেলিভারি এলাকা নির্বাচন করুন <span className="text-red-600">*</span>
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDeliveryZone('inside_dhaka')}
              className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                deliveryZone === 'inside_dhaka'
                  ? 'border-[#244D35] bg-[#244D35]/5 text-[#56351E]'
                  : 'border-[#E8D9C5] hover:bg-[#FAF0DF]/60 text-[#7A5840]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">ঢাকার ভেতরে</span>
                <span className="text-sm font-bold tabular-nums text-[#244D35]">
                  {formatBDT(settings.dhaka_delivery_charge, settings.currency_symbol)}
                </span>
              </div>
              <p className="text-xs text-[#7A5840] mt-0.5">২৪–৪৮ ঘণ্টার মধ্যে ডেলিভারি</p>
            </button>

            <button
              type="button"
              onClick={() => setDeliveryZone('outside_dhaka')}
              className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                deliveryZone === 'outside_dhaka'
                  ? 'border-[#244D35] bg-[#244D35]/5 text-[#56351E]'
                  : 'border-[#E8D9C5] hover:bg-[#FAF0DF]/60 text-[#7A5840]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">ঢাকার বাইরে (সারা দেশ)</span>
                <span className="text-sm font-bold tabular-nums text-[#244D35]">
                  {formatBDT(settings.outside_dhaka_delivery_charge, settings.currency_symbol)}
                </span>
              </div>
              <p className="text-xs text-[#7A5840] mt-0.5">২–৪ কর্মদিবসে হোম ডেলিভারি</p>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="checkout-note" className="block text-sm font-medium text-[#56351E] mb-1.5">
            বিশেষ নির্দেশনা (ঐচ্ছিক)
          </label>
          <input
            id="checkout-note"
            type="text"
            value={customerNote}
            onChange={(e) => setCustomerNote(e.target.value)}
            placeholder="যেমন: বিকেল ৫টার পর ডেলিভারি দিলে ভালো হয়"
            className="w-full h-11 px-3.5 rounded-lg border border-[#E8D9C5] bg-[#FFF8ED]/50 text-[#56351E] text-sm focus:outline-none focus:border-[#244D35] focus:ring-2 focus:ring-[#244D35]/15"
          />
        </div>
      </div>

      {/* Right Column: Product Selection & Order Summary */}
      <div className="lg:col-span-5 flex flex-col justify-between bg-[#FAF0DF]/70 border border-[#E8D9C5] rounded-xl p-5 space-y-5">
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-[#56351E]">আপনার অর্ডার সামারি</h3>

          <div>
            <label htmlFor="checkout-product" className="block text-xs font-medium text-[#7A5840] mb-1.5">
              পণ্য নির্বাচন করুন
            </label>
            <select
              id="checkout-product"
              value={activeProduct?.id || ''}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E8D9C5] bg-[#FFFFFF] text-sm font-medium text-[#56351E] focus:outline-none focus:border-[#244D35]"
            >
              {availableProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_bn}
                </option>
              ))}
            </select>
          </div>

          {activeProduct && activeProduct.variants.length > 0 && (
            <div>
              <span className="block text-xs font-medium text-[#7A5840] mb-1.5">
                পরিমাণ / ওজন বাছাই করুন
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
                {activeProduct.variants.map((v) => {
                  const vPrice =
                    v.sale_price && v.sale_price > 0 && v.sale_price < v.regular_price
                      ? v.sale_price
                      : v.regular_price;
                  const isSelected = activeVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock_quantity <= 0}
                      onClick={() => setVariantId(v.id)}
                      className={`px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer disabled:opacity-45 ${
                        isSelected
                          ? 'border-[#244D35] bg-[#244D35] text-[#FFF8ED]'
                          : 'border-[#E8D9C5] bg-[#FFFFFF] text-[#56351E] hover:border-[#56351E]/40'
                      }`}
                    >
                      <div className="font-semibold truncate">{v.label}</div>
                      <div className={`tabular-nums mt-0.5 ${isSelected ? 'text-[#D6A64F]' : 'text-[#244D35]'}`}>
                        {formatBDT(vPrice, settings.currency_symbol)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-sm font-medium text-[#56351E]">সংখ্যা (Quantity)</span>
            <div className="inline-flex items-center border border-[#E8D9C5] bg-[#FFFFFF] rounded-lg">
              <button
                type="button"
                aria-label="পরিমাণ কমান"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center text-[#56351E] hover:bg-[#FAF0DF] rounded-l-lg cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums text-[#56351E]">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="পরিমাণ বাড়ান"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                className="w-10 h-10 flex items-center justify-center text-[#56351E] hover:bg-[#FAF0DF] rounded-r-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="border-t border-[#E8D9C5] pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-[#56351E]">
              <span>পণ্যের মূল্য</span>
              <span className="font-medium tabular-nums">
                {formatBDT(pricing.regularSubtotal, settings.currency_symbol)}
              </span>
            </div>
            {pricing.discount > 0 && (
              <div className="flex items-center justify-between text-[#244D35]">
                <span>স্পেশাল ছাড়</span>
                <span className="font-medium tabular-nums">
                  - {formatBDT(pricing.discount, settings.currency_symbol)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-[#56351E]">
              <span>সাবটোটাল</span>
              <span className="font-semibold tabular-nums">
                {formatBDT(pricing.subtotal, settings.currency_symbol)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#56351E]">
              <span>ডেলিভারি চার্জ</span>
              <span className="font-medium tabular-nums">
                {pricing.freeDeliveryApplied ? (
                  <span className="text-[#244D35] font-semibold">ফ্রি ডেলিভারি</span>
                ) : (
                  formatBDT(pricing.deliveryCharge, settings.currency_symbol)
                )}
              </span>
            </div>

            {settings.free_delivery_threshold > 0 && !pricing.freeDeliveryApplied && (
              <p className="text-xs text-[#7A5840] flex items-center gap-1.5 pt-1">
                <Truck className="w-3.5 h-3.5 text-[#244D35] shrink-0" />
                <span>
                  আরো {formatBDT(settings.free_delivery_threshold - pricing.subtotal, settings.currency_symbol)} অর্ডার করলে ডেলিভারি ফ্রি!
                </span>
              </p>
            )}

            <div className="border-t border-[#E8D9C5] pt-3 flex items-center justify-between text-base font-bold text-[#56351E]">
              <span>সর্বমোট প্রদেয়</span>
              <span className="text-xl text-[#244D35] tabular-nums" data-testid="checkout-total">
                {formatBDT(pricing.totalAmount, settings.currency_symbol)}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {!pricing.meetsMinOrder && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              ন্যূনতম অর্ডার পরিমাণ {formatBDT(settings.min_order_amount, settings.currency_symbol)}।
            </p>
          )}
          {submitError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || maxStock <= 0 || !pricing.meetsMinOrder}
            className="w-full py-3.5 px-5 rounded-xl bg-[#244D35] hover:bg-[#1B3B28] disabled:opacity-55 disabled:cursor-not-allowed text-[#FFF8ED] text-base font-bold transition-colors cursor-pointer shadow-sm"
          >
            {submitting
              ? 'অর্ডার জমা হচ্ছে...'
              : `অর্ডার নিশ্চিত করুন — ${formatBDT(pricing.totalAmount, settings.currency_symbol)}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-[#7A5840]">
            <ShieldCheck className="w-4 h-4 text-[#244D35]" />
            <span>ক্যাশ অন ডেলিভারি · কোনো অগ্রিম পেমেন্টের প্রয়োজন নেই</span>
          </p>
        </div>
      </div>
    </form>
  );
}
