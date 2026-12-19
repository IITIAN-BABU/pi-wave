import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { useStore } from '../../context/StoreContext';
import { ADMIN_EMAIL, isAdminEmail } from '../../types';
import type { Order } from '../../types';
import { PiWaveLogo } from '../PiWaveLogo';
import { AdminDashboard } from './AdminDashboard';
import { AdminProducts } from './AdminProducts';
import { AdminCategories } from './AdminCategories';
import { AdminBanners } from './AdminBanners';
import { AdminOrders } from './AdminOrders';
import { AdminCoupons } from './AdminCoupons';
import { AdminSettings } from './AdminSettings';

export type AdminTab =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'banners'
  | 'orders'
  | 'coupons'
  | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'products', label: 'Products', icon: <Package size={18} /> },
  { id: 'categories', label: 'Categories', icon: <FolderTree size={18} /> },
  { id: 'banners', label: 'Hero Banners', icon: <ImageIcon size={18} /> },
  { id: 'orders', label: 'Orders', icon: <ShoppingBag size={18} /> },
  { id: 'coupons', label: 'Promo Codes', icon: <Tag size={18} /> },
  { id: 'settings', label: 'Store Settings', icon: <Settings size={18} /> },
];

export const AdminPanel: React.FC = () => {
  const { user, authReady, navigateHome, navigateToAccount, signOut } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [ordersError, setOrdersError] = useState('');

  const authorized = user.isSignedIn && isAdminEmail(user.email);

  useEffect(() => {
    if (!authorized) return;
    const unsub = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list: Order[] = snap.docs
          .map((d) => ({
            ...(d.data() as Order),
            id: d.id,
          }))
          .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
        setAdminOrders(list);
        setOrdersError('');
      },
      (err) => {
        console.warn('Admin orders listener error:', err.message);
        setOrdersError(
          'Unable to read Firestore orders collection. Check your Firestore security rules.'
        );
      }
    );
    return () => unsub();
  }, [authorized]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#565959]">
        Verifying admin access...
      </div>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-lg shadow-sm p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#CC0C39] flex items-center justify-center mx-auto">
            <ShieldAlert size={24} />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#131921]">
            Access Denied
          </h1>
          <p className="text-sm text-[#565959] leading-relaxed">
            The Pi Wave Admin Panel is strictly restricted to{' '}
            <span className="font-semibold text-[#131921]">{ADMIN_EMAIL}</span>.
            {user.isSignedIn
              ? ` You are currently signed in as ${user.email}.`
              : ' Please sign in with the authorized admin account.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!user.isSignedIn ? (
              <button
                type="button"
                onClick={() => navigateToAccount('signin')}
                className="px-5 py-2.5 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-sm font-bold text-[#131921] cursor-pointer"
              >
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void signOut();
                }}
                className="px-5 py-2.5 rounded-md bg-[#131921] hover:bg-[#232F3E] text-sm font-semibold text-white cursor-pointer"
              >
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={navigateHome}
              className="px-5 py-2.5 rounded-md border border-[#D5D9D9] hover:bg-[#F8FAFC] text-sm font-semibold text-[#0F1111] cursor-pointer"
            >
              Back to Store
            </button>
          </div>
        </div>
      </main>
    );
  }

  const currentTabLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Dashboard';

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileDrawerOpen(false);
  };

  const SidebarContent = (mobile = false) => (
    <div className="flex flex-col h-full bg-[#131921] text-white">
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        {(!sidebarCollapsed || mobile) && (
          <button
            type="button"
            onClick={navigateHome}
            className="flex items-center gap-2 cursor-pointer"
          >
            <PiWaveLogo variant="light" size="sm" />
          </button>
        )}
        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close admin menu"
            className="p-1.5 rounded hover:bg-white/10 text-white/80 cursor-pointer"
          >
            <X size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded hover:bg-white/10 text-white/75 hover:text-white cursor-pointer ml-auto"
          >
            {sidebarCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        )}
      </div>

      <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              title={sidebarCollapsed && !mobile ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#FF9900] text-[#131921] font-bold'
                  : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
              } ${sidebarCollapsed && !mobile ? 'justify-center px-0' : ''}`}
            >
              <span className="shrink-0">{item.icon}</span>
              {(!sidebarCollapsed || mobile) && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1 shrink-0">
        {(!sidebarCollapsed || mobile) && (
          <p className="px-2 pb-1 text-[11px] text-[#94A3B8] truncate">
            {user.email}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            void signOut();
          }}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white transition-colors cursor-pointer ${
            sidebarCollapsed && !mobile ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut size={17} className="shrink-0" />
          {(!sidebarCollapsed || mobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-[#0F1111]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {SidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {SidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Admin Top Bar */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 rounded-md hover:bg-[#F1F5F9] text-[#131921] cursor-pointer"
            >
              <Menu size={20} />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#131921] truncate">
              {currentTabLabel}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={navigateHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#131921] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink size={14} /> View Live Store
            </button>
            <button
              type="button"
              onClick={() => {
                void signOut();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#131921] hover:bg-[#232F3E] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <AdminDashboard
              orders={adminOrders}
              ordersError={ordersError}
              onOpenTab={setActiveTab}
            />
          )}
          {activeTab === 'products' && <AdminProducts />}
          {activeTab === 'categories' && <AdminCategories />}
          {activeTab === 'banners' && <AdminBanners />}
          {activeTab === 'orders' && (
            <AdminOrders orders={adminOrders} ordersError={ordersError} />
          )}
          {activeTab === 'coupons' && <AdminCoupons />}
          {activeTab === 'settings' && <AdminSettings />}
        </main>
      </div>
    </div>
  );
};
