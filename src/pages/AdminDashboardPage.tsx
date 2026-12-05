import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  UserCog,
  X,
} from 'lucide-react';
import type { AdminUser, WebsiteSettings } from '../types';
import { api, setAdminToken } from '../lib/api';
import { canPerformAdminAction } from '../lib/commerce';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminCustomersTab } from '../components/admin/AdminCustomersTab';
import { AdminContentTab } from '../components/admin/AdminContentTab';
import { AdminMediaTab } from '../components/admin/AdminMediaTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminTeamTab } from '../components/admin/AdminTeamTab';

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'customers'
  | 'content'
  | 'media'
  | 'settings'
  | 'team';

interface AdminDashboardPageProps {
  currentAdmin: AdminUser | null;
  onAdminUpdated: (admin: AdminUser | null) => void;
}

export function AdminDashboardPage({ currentAdmin, onAdminUpdated }: AdminDashboardPageProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);

  useEffect(() => {
    if (!currentAdmin) {
      navigate('/admin/login', { replace: true });
      return;
    }
    api
      .getAdminSettings()
      .then((res) => setSettings(res.settings))
      .catch(() => {});
  }, [currentAdmin, navigate]);

  if (!currentAdmin) return null;

  const currencySymbol = settings?.currency_symbol || '৳';

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; visible: boolean }> = [
    { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard, visible: true },
    {
      id: 'orders',
      label: 'অর্ডারসমূহ',
      icon: ShoppingBag,
      visible: canPerformAdminAction(currentAdmin.role, 'manage_orders'),
    },
    {
      id: 'products',
      label: 'পণ্য তালিকা',
      icon: Package,
      visible: canPerformAdminAction(currentAdmin.role, 'manage_products'),
    },
    {
      id: 'customers',
      label: 'গ্রাহক তালিকা',
      icon: Users,
      visible: canPerformAdminAction(currentAdmin.role, 'view_customers'),
    },
    {
      id: 'content',
      label: 'ওয়েবসাইট কন্টেন্ট',
      icon: FileText,
      visible: canPerformAdminAction(currentAdmin.role, 'manage_content'),
    },
    {
      id: 'media',
      label: 'মিডিয়া লাইব্রেরি',
      icon: ImageIcon,
      visible: canPerformAdminAction(currentAdmin.role, 'manage_media'),
    },
    {
      id: 'settings',
      label: 'সেটিংস ও ডিসকর্ড',
      icon: Settings,
      visible: canPerformAdminAction(currentAdmin.role, 'manage_settings'),
    },
    { id: 'team', label: 'টিম ও মালিকানা', icon: UserCog, visible: true },
  ];

  const handleLogout = async () => {
    try {
      await api.logoutAdmin();
    } catch {
      // ignore
    }
    setAdminToken(null);
    onAdminUpdated(null);
    navigate('/admin/login', { replace: true });
  };

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'ওভারভিউ';

  return (
    <div className="min-h-screen bg-[#FFF8ED] text-[#56351E] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#56351E] text-[#FFF8ED] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#FFF8ED]/15">
          <Link to="/" className="font-bold text-lg tracking-tight whitespace-nowrap">
            রস ফ্যাক্টরি <span className="text-[#D6A64F] text-sm font-normal">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#FFF8ED]/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#D6A64F] text-[#56351E] font-bold'
                      : 'text-[#FFF8ED]/85 hover:bg-[#FFF8ED]/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-[#FFF8ED]/15 space-y-3 text-xs">
          <div>
            <p className="font-semibold truncate">{currentAdmin.display_name}</p>
            <p className="text-[#FFF8ED]/70 truncate">
              {currentAdmin.email} · {currentAdmin.role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-[#FFF8ED]/25 hover:bg-[#FFF8ED]/10 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-[#FFFFFF] border-b border-[#E8D9C5] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="সাইডবার খুলুন"
              className="lg:hidden p-2 rounded-lg border border-[#E8D9C5] text-[#56351E]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#7A5840]">
              <span>ড্যাশবোর্ড</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#56351E]">{activeNavLabel}</span>
            </div>
          </div>

          <Link
            to="/"
            className="px-3.5 py-2 rounded-lg border border-[#E8D9C5] text-xs font-semibold text-[#56351E] hover:bg-[#FAF0DF] whitespace-nowrap"
          >
            স্টোরফ্রন্ট দেখুন
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && <AdminOverviewTab currencySymbol={currencySymbol} />}
          {activeTab === 'products' && (
            <AdminProductsTab
              currencySymbol={currencySymbol}
              canEdit={canPerformAdminAction(currentAdmin.role, 'manage_products')}
            />
          )}
          {activeTab === 'orders' && (
            <AdminOrdersTab
              currencySymbol={currencySymbol}
              canDelete={canPerformAdminAction(currentAdmin.role, 'delete_orders')}
            />
          )}
          {activeTab === 'customers' && <AdminCustomersTab currencySymbol={currencySymbol} />}
          {activeTab === 'content' && (
            <AdminContentTab
              canEdit={canPerformAdminAction(currentAdmin.role, 'manage_content')}
              onSettingsUpdated={setSettings}
            />
          )}
          {activeTab === 'media' && (
            <AdminMediaTab canEdit={canPerformAdminAction(currentAdmin.role, 'manage_media')} />
          )}
          {activeTab === 'settings' && (
            <AdminSettingsTab
              canEdit={canPerformAdminAction(currentAdmin.role, 'manage_settings')}
              onSettingsUpdated={setSettings}
            />
          )}
          {activeTab === 'team' && (
            <AdminTeamTab
              currentAdmin={currentAdmin}
              onProfileUpdated={(updated) => onAdminUpdated(updated)}
              onOwnershipTransferred={handleLogout}
            />
          )}
        </main>
      </div>
    </div>
  );
}
