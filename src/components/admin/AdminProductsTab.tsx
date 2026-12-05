import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Edit2, Plus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Product, ProductVariant } from '../../types';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/commerce';
import { ResilientImage } from '../ResilientImage';

interface AdminProductsTabProps {
  currencySymbol: string;
  canEdit: boolean;
}

interface EditableVariant {
  id?: string;
  label: string;
  weight_grams: number;
  regular_price: number;
  sale_price: number | null;
  stock_quantity: number;
  sku: string;
  is_default: boolean;
}

export function AdminProductsTab({ currencySymbol, canEdit }: AdminProductsTabProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Form states
  const [categoryId, setCategoryId] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [fullDesc, setFullDesc] = useState('');
  const [weightLabel, setWeightLabel] = useState('১ কেজি');
  const [regularPrice, setRegularPrice] = useState(600);
  const [salePrice, setSalePrice] = useState<string>('540');
  const [stockQuantity, setStockQuantity] = useState(50);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(true);
  const [imagesText, setImagesText] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDesc, setSeoDesc] = useState('');
  const [variants, setVariants] = useState<EditableVariant[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminProducts();
      setProducts(res.products);
      setCategories(res.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পণ্য লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openCreateModal = () => {
    setEditingProduct(null);
    setCategoryId(categories[0]?.id || '');
    setNameBn('');
    setNameEn('');
    setSlug('');
    setShortDesc('');
    setFullDesc('');
    setWeightLabel('১ কেজি');
    setRegularPrice(600);
    setSalePrice('550');
    setStockQuantity(50);
    setDisplayOrder(products.length + 1);
    setIsAvailable(true);
    setIsFeatured(true);
    setImagesText('/src/assets/images/product_jhola_gur_1796464410743.jpg');
    setSeoTitle('');
    setSeoDesc('');
    setVariants([
      {
        label: '১ কেজি',
        weight_grams: 1000,
        regular_price: 600,
        sale_price: 550,
        stock_quantity: 50,
        sku: `RF-${Date.now().toString().slice(-4)}`,
        is_default: true,
      },
    ]);
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setCategoryId(p.category_id || '');
    setNameBn(p.name_bn);
    setNameEn(p.name_en);
    setSlug(p.slug);
    setShortDesc(p.short_description);
    setFullDesc(p.full_description);
    setWeightLabel(p.weight_label);
    setRegularPrice(p.regular_price);
    setSalePrice(p.sale_price ? String(p.sale_price) : '');
    setStockQuantity(p.stock_quantity);
    setDisplayOrder(p.display_order);
    setIsAvailable(p.is_available);
    setIsFeatured(p.is_featured);
    setImagesText(p.images.join('\n'));
    setSeoTitle(p.seo_title);
    setSeoDesc(p.seo_description);
    setVariants(
      p.variants.map((v: ProductVariant) => ({
        id: v.id,
        label: v.label,
        weight_grams: v.weight_grams,
        regular_price: v.regular_price,
        sale_price: v.sale_price,
        stock_quantity: v.stock_quantity,
        sku: v.sku,
        is_default: v.is_default,
      }))
    );
    setShowModal(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
        reader.readAsDataURL(file);
      });
      const res = await api.uploadMedia({
        filename: file.name,
        dataUrl,
        mimeType: file.type,
      });
      setImagesText((prev) => (prev.trim() ? `${prev.trim()}\n${res.asset.url}` : res.asset.url));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    setError(null);

    const images = imagesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      category_id: categoryId || null,
      name_bn: nameBn,
      name_en: nameEn || nameBn,
      slug: slug || undefined,
      short_description: shortDesc,
      full_description: fullDesc,
      weight_label: weightLabel,
      regular_price: Number(regularPrice),
      sale_price: salePrice.trim() ? Number(salePrice) : null,
      stock_quantity: Number(stockQuantity),
      is_available: isAvailable,
      is_featured: isFeatured,
      display_order: Number(displayOrder),
      images,
      seo_title: seoTitle,
      seo_description: seoDesc,
      variants: variants.map((v, idx) => ({
        ...v,
        display_order: idx + 1,
      })),
    };

    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
      } else {
        await api.createProduct(payload);
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'পণ্য সংরক্ষণ ব্যর্থ হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!canEdit) return;
    if (!window.confirm(`আপনি কি নিশ্চিত যে "${p.name_bn}" মুছে ফেলতে চান?`)) return;
    try {
      await api.deleteProduct(p.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি');
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        label: '২ কেজি',
        weight_grams: 2000,
        regular_price: 1150,
        sale_price: 1050,
        stock_quantity: 25,
        sku: `RF-${Date.now().toString().slice(-4)}`,
        is_default: prev.length === 0,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#56351E]">পণ্য ব্যবস্থাপনা (খেজুরের গুড়)</h2>
          <p className="text-sm text-[#7A5840]">পণ্য যোগ, সম্পাদনা, ওজন ভ্যারিয়েন্ট ও স্টক নিয়ন্ত্রণ করুন</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] text-sm font-semibold text-[#FFF8ED] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন পণ্য যোগ করুন</span>
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#7A5840] py-8">পণ্য লোড হচ্ছে...</div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF0DF]/70 text-xs text-[#7A5840] border-b border-[#E8D9C5]">
                <tr>
                  <th className="py-3 px-4 font-semibold">পণ্য</th>
                  <th className="py-3 px-4 font-semibold">ভ্যারিয়েন্ট</th>
                  <th className="py-3 px-4 font-semibold text-right">মূল্য</th>
                  <th className="py-3 px-4 font-semibold text-right">স্টক</th>
                  <th className="py-3 px-4 font-semibold">অবস্থা</th>
                  {canEdit && <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8D9C5]/70">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FFF8ED]/60">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-10 rounded-md overflow-hidden border border-[#E8D9C5] shrink-0 bg-[#FAF0DF]">
                          <ResilientImage
                            src={p.images[0]}
                            alt={p.name_bn}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-semibold text-[#56351E]">{p.name_bn}</div>
                          <div className="text-xs text-[#7A5840]">{p.name_en} · #{p.display_order}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#7A5840]">
                      {p.variants.map((v) => v.label).join(', ') || p.weight_label}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <div className="font-semibold text-[#244D35]">
                        {formatBDT(p.sale_price || p.regular_price, currencySymbol)}
                      </div>
                      {p.sale_price && p.sale_price < p.regular_price && (
                        <div className="text-xs text-[#7A5840] line-through">
                          {formatBDT(p.regular_price, currencySymbol)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-[#56351E]">
                      {p.stock_quantity}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={p.is_available ? 'text-[#244D35] font-semibold' : 'text-red-700 font-semibold'}>
                        {p.is_available ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                      </span>
                      {p.is_featured && <span className="text-[#7A5840]"> · ফিচার্ড</span>}
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          aria-label={`সম্পাদনা ${p.name_bn}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E8D9C5] text-xs font-medium text-[#56351E] hover:bg-[#FAF0DF] mr-2 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>সম্পাদনা</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          aria-label={`মুছুন ${p.name_bn}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E8D9C5] pb-3">
              <h3 className="text-lg font-bold text-[#56351E]">
                {editingProduct ? `পণ্য সম্পাদনা: ${editingProduct.name_bn}` : 'নতুন খেজুরের গুড় যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF0DF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">বাংলা নাম *</label>
                  <input
                    required
                    value={nameBn}
                    onChange={(e) => setNameBn(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
                    placeholder="যেমন: পাটালি খেজুরের গুড়"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">ইংরেজি নাম</label>
                  <input
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
                    placeholder="Patali Khejur Gur"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">ক্যাটাগরি</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] bg-white"
                  >
                    <option value="">সাধারণ</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_bn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">স্লাগ (URL)</label>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
                    placeholder="auto-generated"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">প্রদর্শনের ক্রম</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">মূল ওজন</label>
                  <input
                    value={weightLabel}
                    onChange={(e) => setWeightLabel(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">রেগুলার মূল্য (৳)</label>
                  <input
                    type="number"
                    required
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">সেল মূল্য (৳)</label>
                  <input
                    type="number"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">স্টক</label>
                  <input
                    type="number"
                    required
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#56351E] mb-1">সংক্ষিপ্ত বিবরণ</label>
                <input
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E8D9C5]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#56351E] mb-1">বিস্তারিত বিবরণ</label>
                <textarea
                  rows={3}
                  value={fullDesc}
                  onChange={(e) => setFullDesc(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#E8D9C5]"
                />
              </div>

              {/* Product Images & Upload */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#56351E]">
                    ছবির ইউআরএল (প্রতি লাইনে একটি)
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244D35] cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? 'আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[#E8D9C5] font-mono text-xs"
                />
              </div>

              {/* Weight Variants Builder */}
              <div className="border-t border-[#E8D9C5] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#56351E]">ওজন ভ্যারিয়েন্ট ও মূল্য</span>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="text-xs font-semibold text-[#244D35] hover:underline cursor-pointer"
                  >
                    + ভ্যারিয়েন্ট যোগ করুন
                  </button>
                </div>
                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-6 gap-2 items-center bg-[#FAF0DF]/50 p-2 rounded-lg">
                      <input
                        placeholder="লেবেল (১ কেজি)"
                        value={v.label}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].label = e.target.value;
                          setVariants(next);
                        }}
                        className="col-span-2 h-9 px-2 rounded border border-[#E8D9C5] bg-white text-xs"
                      />
                      <input
                        type="number"
                        placeholder="রেগুলার"
                        value={v.regular_price}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].regular_price = Number(e.target.value);
                          setVariants(next);
                        }}
                        className="h-9 px-2 rounded border border-[#E8D9C5] bg-white text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        placeholder="সেল"
                        value={v.sale_price ?? ''}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].sale_price = e.target.value ? Number(e.target.value) : null;
                          setVariants(next);
                        }}
                        className="h-9 px-2 rounded border border-[#E8D9C5] bg-white text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        placeholder="স্টক"
                        value={v.stock_quantity}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].stock_quantity = Number(e.target.value);
                          setVariants(next);
                        }}
                        className="h-9 px-2 rounded border border-[#E8D9C5] bg-white text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants(variants.filter((_, i) => i !== idx))}
                        className="h-9 px-2 rounded border border-red-200 text-red-700 text-xs hover:bg-red-50 cursor-pointer"
                      >
                        বাদ
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* SEO & Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E8D9C5] pt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">SEO টাইটেল</label>
                  <input
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#56351E] mb-1">SEO বিবরণ</label>
                  <input
                    value={seoDesc}
                    onChange={(e) => setSeoDesc(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#E8D9C5] text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#56351E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                  />
                  <span>স্টোরফ্রন্টে দৃশ্যমান (Available)</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-[#56351E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>ফিচার্ড পণ্য</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8D9C5]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E8D9C5] text-xs font-semibold text-[#56351E] cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] text-xs font-semibold text-[#FFF8ED] cursor-pointer"
                >
                  {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
