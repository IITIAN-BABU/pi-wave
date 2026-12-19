import React, { useState } from 'react';
import { CheckCircle2, MapPin, Package, User } from 'lucide-react';
import { getProductById } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface AccountOrdersPageProps {
  mode: 'account' | 'orders';
  highlightedOrderId?: string;
}

export const AccountOrdersPage: React.FC<AccountOrdersPageProps> = ({
  mode,
  highlightedOrderId,
}) => {
  const {
    user,
    signIn,
    signOut,
    addresses,
    orders,
    navigateToProduct,
    addToCart,
    navigateToOrders,
    navigateToAccount,
  } = useStore();

  const [nameInput, setNameInput] = useState(user.name);
  const [emailInput, setEmailInput] = useState(user.email);
  const [phoneInput, setPhoneInput] = useState(user.phone);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    signIn(nameInput, emailInput, phoneInput);
  };

  return (
    <main className="max-w-[1200px] mx-auto px-3 sm:px-4 py-6">
      <div className="flex items-center gap-3 mb-5">
        <button
          type="button"
          onClick={() => navigateToOrders()}
          className={`px-4 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
            mode === 'orders'
              ? 'bg-[#232F3E] text-white border-[#232F3E]'
              : 'bg-white text-[#0F1111] border-[#D5D9D9] hover:bg-[#F7FAFA]'
          }`}
        >
          Your Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={navigateToAccount}
          className={`px-4 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
            mode === 'account'
              ? 'bg-[#232F3E] text-white border-[#232F3E]'
              : 'bg-white text-[#0F1111] border-[#D5D9D9] hover:bg-[#F7FAFA]'
          }`}
        >
          Account & Addresses
        </button>
      </div>

      {mode === 'orders' ? (
        <section className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0F1111]">
            Your Orders
          </h1>

          {orders.length === 0 ? (
            <div className="bg-white border border-[#D5D9D9] rounded-sm p-10 text-center">
              <Package size={38} className="mx-auto text-[#9CA3AF] mb-2" />
              <p className="text-sm text-[#565959]">You haven't placed any orders yet.</p>
            </div>
          ) : (
            orders.map((order) => {
              const isHighlighted = order.id === highlightedOrderId;
              return (
                <article
                  key={order.id}
                  className={`bg-white rounded-md border overflow-hidden ${
                    isHighlighted ? 'border-[#FF9900] ring-2 ring-[#FF9900]/30' : 'border-[#D5D9D9]'
                  }`}
                >
                  <div className="bg-[#F0F2F2] border-b border-[#D5D9D9] px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs text-[#565959]">
                    <div className="flex flex-wrap gap-6">
                      <div>
                        <span className="block uppercase text-[10px] font-semibold">Order Placed</span>
                        <span className="text-[#0F1111] font-medium">{order.placedAt}</span>
                      </div>
                      <div>
                        <span className="block uppercase text-[10px] font-semibold">Total</span>
                        <span className="text-[#0F1111] font-bold tabular-nums">
                          {formatINR(order.total)}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase text-[10px] font-semibold">Ship To</span>
                        <span className="text-[#007185] font-medium">{order.address.city}</span>
                      </div>
                    </div>
                    <div className="tabular-nums">
                      <span className="uppercase text-[10px] font-semibold mr-1.5">Order #</span>
                      <span className="font-semibold text-[#0F1111]">{order.id}</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0F1111]">
                      <CheckCircle2 size={16} className="text-[#007600]" />
                      <span>{order.status}</span>
                      <span aria-hidden="true" className="text-[#D5D9D9]">·</span>
                      <span className="font-normal text-[#565959] text-xs">
                        {order.deliveryEstimate}
                      </span>
                    </div>

                    <div className="divide-y divide-[#EAEDED]">
                      {order.items.map((item) => {
                        const prod = getProductById(item.productId);
                        if (!prod) return null;
                        return (
                          <div
                            key={item.key}
                            className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center gap-4"
                          >
                            <button
                              type="button"
                              onClick={() => navigateToProduct(prod.id)}
                              className="w-20 h-16 bg-[#F8F9FA] border border-[#EAEDED] rounded-sm p-1 shrink-0 cursor-pointer"
                            >
                              <ProductVisual product={prod} compact />
                            </button>
                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => navigateToProduct(prod.id)}
                                className="text-left text-sm font-semibold text-[#007185] hover:text-[#C7511F] hover:underline line-clamp-1 cursor-pointer"
                              >
                                {prod.title}
                              </button>
                              <p className="text-xs text-[#565959] mt-0.5 tabular-nums">
                                Qty: {item.quantity} · {formatINR(item.unitPrice)} · {item.selectedColor}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                addToCart(
                                  prod.id,
                                  1,
                                  item.selectedColor,
                                  item.selectedSize
                                )
                              }
                              className="px-4 py-1.5 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-semibold text-[#0F1111] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Buy it again
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#D5D9D9] rounded-sm p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#EAEDED]">
              <User size={20} className="text-[#007185]" />
              <h1 className="font-display text-lg font-bold text-[#0F1111]">
                {user.isSignedIn ? 'Your Profile' : 'Sign in to Pi Wave'}
              </h1>
            </div>

            {user.isSignedIn ? (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="block text-xs text-[#565959]">Full name</span>
                  <span className="font-semibold text-[#0F1111]">{user.name}</span>
                </div>
                <div>
                  <span className="block text-xs text-[#565959]">Email</span>
                  <span className="font-semibold text-[#0F1111]">{user.email}</span>
                </div>
                <div>
                  <span className="block text-xs text-[#565959]">Phone</span>
                  <span className="font-semibold text-[#0F1111] tabular-nums">
                    +91 {user.phone}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={signOut}
                  className="mt-2 px-4 py-2 rounded-md border border-[#D5D9D9] hover:bg-[#F7FAFA] text-xs font-semibold text-[#0F1111] cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignInSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#0F1111] mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F1111] mb-1">Email address</label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F1111] mb-1">Mobile number</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 border border-[#D5D9D9] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-semibold text-[#0F1111] cursor-pointer"
                >
                  Continue
                </button>
              </form>
            )}
          </div>

          <div className="bg-white border border-[#D5D9D9] rounded-sm p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#EAEDED]">
              <MapPin size={20} className="text-[#007185]" />
              <h2 className="font-display text-lg font-bold text-[#0F1111]">
                Saved Addresses
              </h2>
            </div>
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-3.5 rounded-md border border-[#E5E7EB] bg-[#FAFAFA] text-xs leading-relaxed"
                >
                  <p className="font-bold text-[#0F1111] text-sm mb-0.5">{addr.fullName}</p>
                  <p className="text-[#333333]">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ''}
                  </p>
                  <p className="text-[#333333]">
                    {addr.city}, {addr.state} – <span className="tabular-nums font-semibold">{addr.pincode}</span>
                  </p>
                  <p className="text-[#565959] mt-1 tabular-nums">Phone: +91 {addr.phone}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
};
