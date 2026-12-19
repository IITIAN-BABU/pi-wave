import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useStore } from '../../context/StoreContext';
import type { Order, OrderStatus } from '../../types';
import { formatINR } from '../../utils/format';

interface AdminOrdersProps {
  orders: Order[];
  ordersError: string;
}

const FILTER_TABS: ('All' | OrderStatus)[] = [
  'All',
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  Confirmed: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  'Preparing Dispatch': 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  Shipped: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
  Delivered: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  Cancelled: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
};

export const AdminOrders: React.FC<AdminOrdersProps> = ({ orders, ordersError }) => {
  const { getProductById, showToast } = useStore();
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const filtered = useMemo(
    () =>
      statusFilter === 'All'
        ? orders
        : orders.filter((o) => o.status === statusFilter),
    [orders, statusFilter]
  );

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setUpdating(true);
    try {
      await updateDoc(doc(db, 'orders', order.id), { status: nextStatus });
      if (order.customerUid) {
        updateDoc(doc(db, 'users', order.customerUid, 'orders', order.id), {
          status: nextStatus,
        }).catch(() => {});
      }
      showToast(`Order #${order.id} updated to ${nextStatus}`);
    } catch (err) {
      console.error('Update order status failed:', err);
      showToast('Could not update order status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-5 animate-pw-fade-in">
      {ordersError && (
        <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
          {ordersError}
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#E2E8F0] rounded-lg p-2">
        {FILTER_TABS.map((tab) => {
          const active = tab === statusFilter;
          const count =
            tab === 'All'
              ? orders.length
              : orders.filter((o) => o.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#131921] text-white'
                  : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#131921]'
              }`}
            >
              {tab} <span className="opacity-70 tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            No orders found for this status.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order ID</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#131921] tabular-nums whitespace-nowrap">
                      #{order.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#131921]">
                        {order.customerName || order.address?.fullName || 'Guest'}
                      </p>
                      <p className="text-[11px] text-[#64748B]">{order.address?.city}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[#334155] uppercase text-[11px]">
                      {order.paymentMethod}
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B] whitespace-nowrap">
                      {order.placedAt}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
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
      </div>

      {/* Order Detail Slide-Over */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSelectedOrderId(null)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-pw-fade-in">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#131921] tabular-nums">
                  Order #{selectedOrder.id}
                </h2>
                <p className="text-xs text-[#64748B]">{selectedOrder.placedAt}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="p-1.5 rounded hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* Status Update */}
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <label className="block font-bold text-[#131921]">Update Status</label>
                <select
                  disabled={updating}
                  value={selectedOrder.status}
                  onChange={(e) => {
                    void handleStatusChange(
                      selectedOrder,
                      e.target.value as OrderStatus
                    );
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] cursor-pointer"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer Details */}
              <div className="space-y-1.5 border-b border-[#E2E8F0] pb-4">
                <h3 className="font-display font-bold text-sm text-[#131921]">
                  Customer & Shipping
                </h3>
                <p className="font-semibold text-[#0F1111]">
                  {selectedOrder.customerName || selectedOrder.address?.fullName}
                </p>
                {selectedOrder.customerEmail && (
                  <p className="text-[#64748B]">{selectedOrder.customerEmail}</p>
                )}
                <p className="text-[#334155] tabular-nums">
                  Phone: +91 {selectedOrder.customerPhone || selectedOrder.address?.phone}
                </p>
                <p className="text-[#334155] leading-relaxed">
                  {selectedOrder.address?.line1}
                  {selectedOrder.address?.line2 ? `, ${selectedOrder.address.line2}` : ''},{' '}
                  {selectedOrder.address?.city}, {selectedOrder.address?.state} –{' '}
                  <span className="tabular-nums font-semibold">
                    {selectedOrder.address?.pincode}
                  </span>
                </p>
              </div>

              {/* Items */}
              <div className="space-y-2 border-b border-[#E2E8F0] pb-4">
                <h3 className="font-display font-bold text-sm text-[#131921]">
                  Items ({selectedOrder.items.length})
                </h3>
                <ul className="divide-y divide-[#F1F5F9]">
                  {selectedOrder.items.map((item) => {
                    const prod = getProductById(item.productId);
                    return (
                      <li key={item.key} className="py-2 flex justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#131921] truncate">
                            {prod?.shortTitle || item.productId}
                          </p>
                          <p className="text-[#64748B]">
                            Qty {item.quantity} · {item.selectedColor}
                            {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                          </p>
                        </div>
                        <span className="font-bold text-[#131921] tabular-nums shrink-0">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Totals */}
              <div className="space-y-1.5 tabular-nums">
                <div className="flex justify-between text-[#64748B]">
                  <span>Payment Method</span>
                  <span className="text-[#131921] font-medium">
                    {selectedOrder.paymentDetail}
                  </span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span>{formatINR(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-[#047857]">
                    <span>Discount</span>
                    <span>-{formatINR(selectedOrder.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#64748B]">
                  <span>Delivery</span>
                  <span>
                    {selectedOrder.deliveryFee === 0
                      ? 'FREE'
                      : formatINR(selectedOrder.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#131921] pt-2 border-t border-[#E2E8F0]">
                  <span>Total</span>
                  <span>{formatINR(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
