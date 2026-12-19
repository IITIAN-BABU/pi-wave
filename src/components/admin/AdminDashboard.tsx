import React from 'react';
import {
  ArrowRight,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Order, OrderStatus } from '../../types';
import { formatINR } from '../../utils/format';
import type { AdminTab } from './AdminPanel';

interface AdminDashboardProps {
  orders: Order[];
  ordersError: string;
  onOpenTab: (tab: AdminTab) => void;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  Confirmed: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  'Preparing Dispatch': 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  Shipped: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
  Delivered: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  Cancelled: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  orders,
  ordersError,
  onOpenTab,
}) => {
  const { allProducts, hasCloudProducts } = useStore();

  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const pendingOrders = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Confirmed'
  ).length;
  const recentOrders = orders.slice(0, 5);

  const cards = [
    {
      label: 'Total Revenue',
      value: formatINR(totalRevenue),
      icon: <IndianRupee size={18} className="text-[#FF9900]" />,
      note: 'Excludes cancelled orders',
    },
    {
      label: 'Total Orders',
      value: orders.length.toLocaleString('en-IN'),
      icon: <ShoppingBag size={18} className="text-[#007185]" />,
      note: 'Synced from Firestore',
    },
    {
      label: 'Pending Orders',
      value: pendingOrders.toLocaleString('en-IN'),
      icon: <Clock size={18} className="text-[#B45309]" />,
      note: 'Pending or confirmed',
    },
    {
      label: 'Total Products',
      value: allProducts.length.toLocaleString('en-IN'),
      icon: <Package size={18} className="text-[#131921]" />,
      note: hasCloudProducts ? 'Live in Firestore' : 'Using default catalog',
    },
  ];

  return (
    <div className="space-y-6 animate-pw-fade-in">
      {ordersError && (
        <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
          {ordersError}
        </div>
      )}

      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">
                {card.label}
              </span>
              <span className="w-8 h-8 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center">
                {card.icon}
              </span>
            </div>
            <p className="font-display text-2xl font-bold text-[#131921] tabular-nums">
              {card.value}
            </p>
            <p className="text-[11px] text-[#64748B]">{card.note}</p>
          </div>
        ))}
      </div>

      {/* 5 Most Recent Orders */}
      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#131921]">
            Recent Orders
          </h2>
          <button
            type="button"
            onClick={() => onOpenTab('orders')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#007185] hover:text-[#C7511F] cursor-pointer"
          >
            View all orders <ArrowRight size={13} />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            No orders placed yet. New customer orders will appear here live.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order ID</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onOpenTab('orders')}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#131921] tabular-nums whitespace-nowrap">
                      #{order.id}
                    </td>
                    <td className="px-5 py-3.5 text-[#334155]">
                      {order.customerName || order.address?.fullName || 'Guest'}
                    </td>
                    <td className="px-5 py-3.5 text-[#64748B] whitespace-nowrap">
                      {order.placedAt}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                          STATUS_STYLE[order.status] ?? STATUS_STYLE.Pending
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#131921] text-right tabular-nums whitespace-nowrap">
                      {formatINR(order.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
