import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { formatBDT } from '../lib/commerce';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  currencySymbol: string;
  onOrderProduct: (product: Product) => void;
}

export function ProductCard({ product, currencySymbol, onOrderProduct }: ProductCardProps) {
  const defaultVariant =
    product.variants.find((v) => v.is_default) || product.variants[0] || null;

  const regularPrice = defaultVariant ? defaultVariant.regular_price : product.regular_price;
  const salePrice = defaultVariant ? defaultVariant.sale_price : product.sale_price;
  const hasDiscount =
    salePrice !== null && salePrice !== undefined && salePrice > 0 && salePrice < regularPrice;
  const activePrice = hasDiscount ? salePrice! : regularPrice;
  const stockCount = defaultVariant ? defaultVariant.stock_quantity : product.stock_quantity;
  const inStock = product.is_available && stockCount > 0;
  const primaryImage = product.images[0] || '';

  return (
    <article className="group bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/products/${encodeURIComponent(product.slug)}`}
        className="block relative aspect-[4/3] w-full overflow-hidden bg-[#FAF0DF]"
      >
        <ResilientImage
          src={primaryImage}
          alt={product.name_bn}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata (Zero-Pill Discipline) */}
        <div className="flex items-center gap-2 text-xs text-[#7A5840] mb-1.5">
          <span>{product.category_name || 'খেজুরের গুড়'}</span>
          <span aria-hidden="true">·</span>
          <span>{defaultVariant?.label || product.weight_label}</span>
          <span aria-hidden="true">·</span>
          <span className={inStock ? 'text-[#244D35] font-medium' : 'text-red-700 font-medium'}>
            {inStock ? 'স্টকে আছে' : 'স্টক শেষ'}
          </span>
        </div>

        <Link
          to={`/products/${encodeURIComponent(product.slug)}`}
          className="text-lg font-semibold text-[#56351E] hover:text-[#244D35] transition-colors line-clamp-1"
        >
          {product.name_bn}
        </Link>

        <p className="mt-1.5 text-sm text-[#56351E]/80 line-clamp-2 leading-relaxed">
          {product.short_description}
        </p>

        <div className="mt-auto pt-4 flex items-baseline justify-between gap-3 border-t border-[#E8D9C5]/70">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-lg font-bold text-[#244D35]">
              {formatBDT(activePrice, currencySymbol)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-[#7A5840]/70 line-through">
                {formatBDT(regularPrice, currencySymbol)}
              </span>
            )}
          </div>
          <span className="text-xs text-[#7A5840]">
            {product.variants.length > 1 ? `${product.variants.length}টি ওজন` : defaultVariant?.label || product.weight_label}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Link
            to={`/products/${encodeURIComponent(product.slug)}`}
            className="inline-flex items-center justify-center px-3 py-2.5 rounded-lg border border-[#E8D9C5] text-xs font-semibold text-[#56351E] hover:bg-[#FAF0DF] transition-colors whitespace-nowrap"
          >
            বিস্তারিত দেখুন
          </Link>
          <button
            type="button"
            disabled={!inStock}
            onClick={() => onOrderProduct(product)}
            className="inline-flex items-center justify-center px-3 py-2.5 rounded-lg bg-[#244D35] hover:bg-[#1B3B28] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#FFF8ED] transition-colors whitespace-nowrap cursor-pointer"
          >
            অর্ডার করুন
          </button>
        </div>
      </div>
    </article>
  );
}
