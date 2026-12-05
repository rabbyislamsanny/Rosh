import { useEffect, useState, type FormEvent } from 'react';
import { Download, Edit2, Printer, Search, Trash2, X } from 'lucide-react';
import type { DeliveryZone, Order, OrderStatus } from '../../types';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/commerce';

interface AdminOrdersTabProps {
  currencySymbol: string;
  canDelete: boolean;
}

const ORDER_STATUSES: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'পেন্ডিং' },
  { value: 'confirmed', label: 'নিশ্চিত' },
  { value: 'processing', label: 'প্রস্তুত হচ্ছে' },
  { value: 'shipped', label: 'পাঠানো হয়েছে' },
  { value: 'delivered', label: 'ডেলিভারড' },
  { value: 'cancelled', label: 'বাতিল' },
];

export function AdminOrdersTab({ currencySymbol, canDelete }: AdminOrdersTabProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editForm, setEditForm] = useState<{
    customer_name: string;
    customer_phone: string;
    district: string;
    thana: string;
    full_address: string;
    delivery_zone: DeliveryZone;
    status: OrderStatus;
    admin_note: string;
  } | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await api.getOrders({
        search: search || undefined,
        status: statusFilter,
        date: dateFilter || undefined,
      });
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [statusFilter, dateFilter]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await api.updateOrder(orderId, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'স্ট্যাটাস আপডেট করা যায়নি');
    }
  };

  const openEditModal = (o: Order) => {
    setEditingOrder(o);
    setEditForm({
      customer_name: o.customer_name,
      customer_phone: o.customer_phone,
      district: o.district,
      thana: o.thana,
      full_address: o.full_address,
      delivery_zone: o.delivery_zone,
      status: o.status,
      admin_note: o.admin_note || '',
    });
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingOrder || !editForm) return;
    try {
      const res = await api.updateOrder(editingOrder.id, editForm);
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      setEditingOrder(null);
      setEditForm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অর্ডার আপডেট করা যায়নি');
    }
  };

  const handleDeleteOrder = async (o: Order) => {
    if (!canDelete) return;
    if (!window.confirm(`অর্ডার ${o.order_code} স্থায়ীভাবে মুছে ফেলতে চান?`)) return;
    try {
      await api.deleteOrder(o.id);
      setOrders((prev) => prev.filter((item) => item.id !== o.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#56351E]">অর্ডার ব্যবস্থাপনা</h2>
          <p className="text-sm text-[#7A5840]">অর্ডার অনুসন্ধান, স্ট্যাটাস পরিবর্তন, ইনভয়েস প্রিন্ট ও CSV ডাউনলোড</p>
        </div>
        <button
          type="button"
          onClick={() => api.downloadOrdersCsv(statusFilter)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E8D9C5] bg-[#FFFFFF] hover:bg-[#FAF0DF] text-xs font-semibold text-[#56351E] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>CSV ডাউনলোড</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadOrders();
          }}
          className="flex-1 min-w-[220px] flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7A5840] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="অর্ডার আইডি, গ্রাহকের নাম বা ফোন..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E8D9C5] text-sm"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-[#56351E] text-[#FFF8ED] text-xs font-semibold cursor-pointer"
          >
            খুঁজুন
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="স্ট্যাটাস অনুযায়ী ফিল্টার"
          className="h-10 px-3 rounded-lg border border-[#E8D9C5] bg-white text-xs font-medium text-[#56351E]"
        >
          <option value="all">সকল স্ট্যাটাস</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="তারিখ অনুযায়ী ফিল্টার"
          className="h-10 px-3 rounded-lg border border-[#E8D9C5] text-xs text-[#56351E]"
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-2.5">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#7A5840] py-8">অর্ডার তালিকা লোড হচ্ছে...</div>
      ) : orders.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl p-10 text-center text-sm text-[#7A5840]">
          কোনো অর্ডার পাওয়া যায়নি।
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E8D9C5] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF0DF]/70 text-xs text-[#7A5840] border-b border-[#E8D9C5]">
                <tr>
                  <th className="py-3 px-4 font-semibold">অর্ডার আইডি</th>
                  <th className="py-3 px-4 font-semibold">গ্রাহক ও ঠিকানা</th>
                  <th className="py-3 px-4 font-semibold">পণ্য</th>
                  <th className="py-3 px-4 font-semibold text-right">মোট বিল</th>
                  <th className="py-3 px-4 font-semibold">স্ট্যাটাস</th>
                  <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8D9C5]/70">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFF8ED]/60">
                    <td className="py-3 px-4 align-top">
                      <div className="font-mono-tabular font-bold text-[#56351E]">{o.order_code}</div>
                      <div className="text-[11px] font-mono-tabular text-[#7A5840]">
                        {o.created_at.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <div className="font-semibold text-[#56351E]">{o.customer_name}</div>
                      <div className="text-xs font-mono-tabular text-[#244D35]">{o.customer_phone}</div>
                      <div className="text-xs text-[#7A5840] max-w-[220px] truncate">
                        {o.full_address}, {o.thana}, {o.district}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top text-xs text-[#56351E]">
                      {o.items.map((it) => (
                        <div key={it.id}>
                          {it.product_name} ({it.variant_label}) × {it.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="py-3 px-4 align-top text-right tabular-nums">
                      <div className="font-bold text-[#244D35]">
                        {formatBDT(o.total_amount, currencySymbol)}
                      </div>
                      <div className="text-[11px] text-[#7A5840]">
                        ডেলিভারি: {formatBDT(o.delivery_charge, currencySymbol)}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                        aria-label={`স্ট্যাটাস ${o.order_code}`}
                        className="h-8 px-2 rounded-md border border-[#E8D9C5] bg-white text-xs font-medium text-[#56351E]"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 align-top text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(o)}
                        title="ইনভয়েস প্রিন্ট"
                        aria-label={`ইনভয়েস ${o.order_code}`}
                        className="inline-flex items-center p-1.5 rounded-md border border-[#E8D9C5] text-[#56351E] hover:bg-[#FAF0DF] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(o)}
                        title="সম্পাদনা"
                        aria-label={`সম্পাদনা ${o.order_code}`}
                        className="inline-flex items-center p-1.5 rounded-md border border-[#E8D9C5] text-[#56351E] hover:bg-[#FAF0DF] cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(o)}
                          title="মুছে ফেলুন"
                          aria-label={`মুছুন ${o.order_code}`}
                          className="inline-flex items-center p-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && editForm && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8D9C5] rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8D9C5] pb-3">
              <h3 className="font-bold text-[#56351E]">অর্ডার সম্পাদনা: {editingOrder.order_code}</h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1 rounded hover:bg-[#FAF0DF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">গ্রাহকের নাম</label>
                  <input
                    value={editForm.customer_name}
                    onChange={(e) => setEditForm({ ...editForm, customer_name: e.target.value })}
                    className="w-full h-9 px-3 rounded border border-[#E8D9C5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">মোবাইল</label>
                  <input
                    value={editForm.customer_phone}
                    onChange={(e) => setEditForm({ ...editForm, customer_phone: e.target.value })}
                    className="w-full h-9 px-3 rounded border border-[#E8D9C5]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">জেলা</label>
                  <input
                    value={editForm.district}
                    onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                    className="w-full h-9 px-3 rounded border border-[#E8D9C5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">থানা</label>
                  <input
                    value={editForm.thana}
                    onChange={(e) => setEditForm({ ...editForm, thana: e.target.value })}
                    className="w-full h-9 px-3 rounded border border-[#E8D9C5]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">ঠিকানা</label>
                <input
                  value={editForm.full_address}
                  onChange={(e) => setEditForm({ ...editForm, full_address: e.target.value })}
                  className="w-full h-9 px-3 rounded border border-[#E8D9C5]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">ডেলিভারি জোন</label>
                  <select
                    value={editForm.delivery_zone}
                    onChange={(e) =>
                      setEditForm({ ...editForm, delivery_zone: e.target.value as DeliveryZone })
                    }
                    className="w-full h-9 px-2 rounded border border-[#E8D9C5] bg-white"
                  >
                    <option value="inside_dhaka">Inside Dhaka</option>
                    <option value="outside_dhaka">Outside Dhaka</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">স্ট্যাটাস</label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({ ...editForm, status: e.target.value as OrderStatus })
                    }
                    className="w-full h-9 px-2 rounded border border-[#E8D9C5] bg-white"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">অ্যাডমিন নোট</label>
                <input
                  value={editForm.admin_note}
                  onChange={(e) => setEditForm({ ...editForm, admin_note: e.target.value })}
                  className="w-full h-9 px-3 rounded border border-[#E8D9C5]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E8D9C5]">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-lg border border-[#E8D9C5] text-xs font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#244D35] text-white text-xs font-semibold cursor-pointer"
                >
                  আপডেট করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E8D9C5] rounded-2xl w-full max-w-xl p-8 print-only-container space-y-6">
            <div className="flex items-start justify-between border-b border-[#E8D9C5] pb-4">
              <div>
                <h3 className="text-xl font-bold text-[#56351E]">Rosh Factory (রস ফ্যাক্টরি)</h3>
                <p className="text-xs text-[#7A5840]">প্রিমিয়াম বাংলাদেশি খেজুরের গুড় — ইনভয়েস</p>
              </div>
              <div className="text-right">
                <p className="font-mono-tabular text-sm font-bold text-[#56351E]">
                  {invoiceOrder.order_code}
                </p>
                <p className="text-xs text-[#7A5840]">{invoiceOrder.created_at.slice(0, 10)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#7A5840]">গ্রাহকের তথ্য</p>
                <p className="font-bold text-[#56351E] mt-1">{invoiceOrder.customer_name}</p>
                <p className="tabular-nums">{invoiceOrder.customer_phone}</p>
                <p>
                  {invoiceOrder.full_address}, {invoiceOrder.thana}, {invoiceOrder.district}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-[#7A5840]">পেমেন্ট পদ্ধতি</p>
                <p className="font-bold text-[#244D35] mt-1">Cash on Delivery (COD)</p>
                <p>জোন: {invoiceOrder.delivery_zone === 'inside_dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে'}</p>
              </div>
            </div>

            <table className="w-full text-xs border-t border-b border-[#E8D9C5]">
              <thead>
                <tr className="border-b border-[#E8D9C5] text-[#7A5840]">
                  <th className="py-2 text-left">পণ্য ও ওজন</th>
                  <th className="py-2 text-right">দর</th>
                  <th className="py-2 text-right">সংখ্যা</th>
                  <th className="py-2 text-right">মোট</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOrder.items.map((it) => (
                  <tr key={it.id} className="border-b border-[#E8D9C5]/50">
                    <td className="py-2.5 font-medium text-[#56351E]">
                      {it.product_name} ({it.variant_label})
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatBDT(it.unit_price, currencySymbol)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{it.quantity}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      {formatBDT(it.line_total, currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-1.5 text-xs text-right">
              <p>
                সাবটোটাল: <strong className="tabular-nums">{formatBDT(invoiceOrder.subtotal, currencySymbol)}</strong>
              </p>
              <p>
                ডেলিভারি চার্জ:{' '}
                <strong className="tabular-nums">{formatBDT(invoiceOrder.delivery_charge, currencySymbol)}</strong>
              </p>
              <p className="text-base font-bold text-[#244D35] pt-1">
                সর্বমোট: <span className="tabular-nums">{formatBDT(invoiceOrder.total_amount, currencySymbol)}</span>
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E8D9C5] no-print">
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="px-4 py-2 rounded-lg border border-[#E8D9C5] text-xs font-semibold cursor-pointer"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#244D35] text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>প্রিন্ট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
