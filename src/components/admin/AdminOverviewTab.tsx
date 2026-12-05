import { useEffect, useState } from 'react';
import type { OverviewMetrics } from '../../types';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/commerce';

const STATUS_LABELS: Record<string, string> = {
  pending: 'পেন্ডিং',
  confirmed: 'নিশ্চিত',
  processing: 'প্রস্তুত হচ্ছে',
  shipped: 'পাঠানো হয়েছে',
  delivered: 'ডেলিভারড',
  cancelled: 'বাতিল',
};

export function AdminOverviewTab({ currencySymbol }: { currencySymbol: string }) {
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getOverview()
      .then(setMetrics)
      .catch((err) => setError(err instanceof Error ? err.message : 'তথ্য লোড করা যায়নি'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-[#7A5840] py-8">ড্যাশবোর্ড তথ্য লোড হচ্ছে...</div>;
  }
  if (error || !metrics) {
    return <div className="text-sm text-red-700 py-8">{error || 'তথ্য পাওয়া যায়নি'}</div>;
  }

  const maxRev = Math.max(1, ...metrics.dailySales.map((d) => d.revenue));

  const kpis = [
    { label: 'মোট বিক্রয়', value: formatBDT(metrics.totalSales, currencySymbol), accent: 'text-[#244D35]' },
    { label: 'মোট অর্ডার', value: String(metrics.totalOrders), accent: 'text-[#56351E]' },
    { label: 'পেন্ডিং অর্ডার', value: String(metrics.pendingOrders), accent: 'text-amber-700' },
    { label: 'নিশ্চিত অর্ডার', value: String(metrics.confirmedOrders), accent: 'text-[#244D35]' },
    { label: 'ডেলিভারড', value: String(metrics.deliveredOrders), accent: 'text-emerald-700' },
    { label: 'বাতিল', value: String(metrics.cancelledOrders), accent: 'text-red-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#56351E]">ব্যবসায়িক সারসংক্ষেপ</h2>
        <p className="text-sm text-[#7A5840]">রস ফ্যাক্টরির রিয়েল-টাইম অর্ডার ও বিক্রয় বিশ্লেষণ</p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-4"
          >
            <p className="text-xs text-[#7A5840]">{k.label}</p>
            <p className={`mt-1.5 text-xl font-bold tabular-nums ${k.accent}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Sales Analytics Chart */}
      <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-[#56351E]">দৈনিক বিক্রয় বিশ্লেষণ</h3>
          <span className="text-xs text-[#7A5840]">সর্বশেষ ১০ দিন</span>
        </div>
        {metrics.dailySales.length === 0 ? (
          <p className="text-sm text-[#7A5840] py-8 text-center">
            এখনো কোনো বিক্রয় ডেটা তৈরি হয়নি। প্রথম অর্ডার আসার পর এখানে চার্ট দেখা যাবে।
          </p>
        ) : (
          <div className="flex items-end gap-3 h-44 pt-4 border-b border-[#E8D9C5] overflow-x-auto">
            {metrics.dailySales.map((d) => {
              const pct = Math.max(8, Math.round((d.revenue / maxRev) * 100));
              return (
                <div key={d.date} className="flex-1 min-w-[56px] flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-mono-tabular text-[#56351E]">
                    {formatBDT(d.revenue, currencySymbol)}
                  </span>
                  <div
                    className="w-full max-w-[40px] rounded-t-md bg-[#244D35] transition-all"
                    style={{ height: `${pct}%` }}
                    title={`${d.date}: ${d.orders} অর্ডার (${formatBDT(d.revenue, currencySymbol)})`}
                  />
                  <span className="text-[11px] font-mono-tabular text-[#7A5840] pb-1">
                    {d.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Orders Table */}
      <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E8D9C5] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#56351E]">সাম্প্রতিক অর্ডারসমূহ</h3>
        </div>
        {metrics.recentOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#7A5840]">এখনো কোনো অর্ডার জমা পড়েনি।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF0DF]/70 text-xs text-[#7A5840] border-b border-[#E8D9C5]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">অর্ডার আইডি</th>
                  <th className="py-2.5 px-4 font-semibold">গ্রাহক</th>
                  <th className="py-2.5 px-4 font-semibold">পণ্য</th>
                  <th className="py-2.5 px-4 font-semibold text-right">মোট</th>
                  <th className="py-2.5 px-4 font-semibold">স্ট্যাটাস</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8D9C5]/70">
                {metrics.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFF8ED]/60">
                    <td className="py-2.5 px-4 font-mono-tabular font-semibold text-[#56351E]">
                      {o.order_code}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#56351E]">{o.customer_name}</div>
                      <div className="text-xs text-[#7A5840] tabular-nums">{o.customer_phone}</div>
                    </td>
                    <td className="py-2.5 px-4 text-[#56351E]">
                      {o.items[0]?.product_name} ({o.items[0]?.variant_label}) × {o.items[0]?.quantity}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-[#244D35]">
                      {formatBDT(o.total_amount, currencySymbol)}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-medium text-[#56351E]">
                      {STATUS_LABELS[o.status] || o.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
