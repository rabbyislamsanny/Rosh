import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import type { Customer } from '../../types';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/commerce';

export function AdminCustomersTab({ currencySymbol }: { currencySymbol: string }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getCustomers()
      .then((res) => setCustomers(res.customers))
      .catch((err) => setError(err instanceof Error ? err.message : 'গ্রাহক তালিকা লোড করা যায়নি'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.district.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#56351E]">গ্রাহক তালিকা</h2>
          <p className="text-sm text-[#7A5840]">গ্রাহকদের যোগাযোগ, ডেলিভারি ঠিকানা এবং পূর্ববর্তী অর্ডার ইতিহাস</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#7A5840] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম, ফোন বা জেলা..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E8D9C5] bg-white text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#7A5840] py-8">গ্রাহক তথ্য লোড হচ্ছে...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E8D9C5] rounded-xl p-10 text-center text-sm text-[#7A5840]">
          কোনো গ্রাহকের তথ্য এখনো সংরক্ষিত হয়নি।
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const isExpanded = expandedId === c.id;
            return (
              <div
                key={c.id}
                className="bg-white border border-[#E8D9C5] rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : c.id)}
                  className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-[#FFF8ED]/50 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-[#56351E]">{c.name}</div>
                    <div className="text-xs font-mono-tabular text-[#244D35] mt-0.5">{c.phone}</div>
                    <div className="text-xs text-[#7A5840] mt-0.5">
                      {c.full_address}, {c.thana}, {c.district}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right tabular-nums">
                      <div className="text-xs text-[#7A5840]">মোট অর্ডার: {c.total_orders}টি</div>
                      <div className="font-bold text-[#244D35]">
                        {formatBDT(c.total_spent, currencySymbol)}
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#7A5840]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#7A5840]" />
                    )}
                  </div>
                </button>

                {isExpanded && c.orders && (
                  <div className="border-t border-[#E8D9C5] bg-[#FAF0DF]/40 px-5 py-4 space-y-2">
                    <p className="text-xs font-bold text-[#56351E]">অর্ডার ইতিহাস</p>
                    {c.orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white border border-[#E8D9C5] rounded-lg px-3 py-2"
                      >
                        <span className="font-mono-tabular font-bold text-[#56351E]">
                          {o.order_code}
                        </span>
                        <span className="text-[#7A5840]">{o.created_at.slice(0, 10)}</span>
                        <span className="text-[#56351E]">
                          {o.items.map((it) => `${it.product_name} × ${it.quantity}`).join(', ')}
                        </span>
                        <span className="font-bold tabular-nums text-[#244D35]">
                          {formatBDT(o.total_amount, currencySymbol)} ({o.status})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
