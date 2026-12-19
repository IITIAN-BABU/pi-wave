import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react';
import { INDIAN_BANKS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import type { Address, Order, PaymentMethod } from '../types';
import { formatFullAddressLine } from '../data/indianStates';
import { formatINR } from '../utils/format';
import { AddressForm } from './AddressForm';
import { PiWaveLogo } from './PiWaveLogo';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    deliveryFee,
    coupons,
    storeSettings,
    getProductById,
    addresses,
    defaultAddress,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    user,
    placeOrder,
    navigateToCart,
    navigateToOrders,
    navigateToAccount,
    navigateHome,
  } = useStore();

  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddress?.id ?? addresses[0]?.id ?? ''
  );
  const [addressFormMode, setAddressFormMode] = useState<'closed' | 'add' | 'edit'>('closed');
  const [editingAddress, setEditingAddress] = useState<Address | undefined>(undefined);

  // Payment Fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [selectedBank, setSelectedBank] = useState(INDIAN_BANKS[0]);

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');

  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? defaultAddress ?? addresses[0];

  const grandTotal = Math.max(0, cartSubtotal - promoDiscount + deliveryFee);

  const handleSaveAddress = (data: Omit<Address, 'id'>) => {
    if (addressFormMode === 'edit' && editingAddress) {
      updateAddress(editingAddress.id, data);
      setSelectedAddressId(editingAddress.id);
    } else {
      const created = addAddress(data);
      setSelectedAddressId(created.id);
    }
    setAddressFormMode('closed');
    setEditingAddress(undefined);
    setFormError('');
  };

  const activeCoupons = coupons.filter((c) => c.active);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoDiscount(0);
      setPromoMessage('Enter a promo code to apply.');
      return;
    }
    const matched = coupons.find((c) => c.code.trim().toUpperCase() === code);
    if (!matched || !matched.active) {
      setPromoDiscount(0);
      setPromoMessage(
        matched && !matched.active
          ? `Code ${code} is currently inactive.`
          : activeCoupons.length > 0
          ? `Invalid code. Active codes: ${activeCoupons.map((c) => c.code).join(', ')}.`
          : 'Invalid promo code.'
      );
      return;
    }
    if (cartSubtotal < matched.minOrder) {
      setPromoDiscount(0);
      setPromoMessage(
        `Add ${formatINR(matched.minOrder - cartSubtotal)} more to use ${matched.code} (min order ${formatINR(matched.minOrder)}).`
      );
      return;
    }
    const rawDiscount =
      matched.type === 'percent'
        ? Math.round(cartSubtotal * (matched.value / 100))
        : Math.round(matched.value);
    const capped =
      matched.maxDiscount && matched.maxDiscount > 0
        ? Math.min(rawDiscount, matched.maxDiscount)
        : rawDiscount;
    const finalDiscount = Math.min(cartSubtotal, Math.max(0, capped));
    setPromoDiscount(finalDiscount);
    setPromoMessage(`Applied ${matched.code} — saved ${formatINR(finalDiscount)}!`);
  };

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      setFormError('Please select or add a delivery address.');
      return;
    }
    let paymentDetail = 'Cash on Delivery';
    if (paymentMethod === 'upi') {
      if (upiId.trim() && !upiId.includes('@')) {
        setFormError('Please enter a valid UPI ID (e.g., name@okhdfcbank).');
        return;
      }
      paymentDetail = upiId.trim() || 'UPI Instant Pay';
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) {
        setFormError('Please enter a valid debit/credit card number.');
        return;
      }
      paymentDetail = `Card ending •••• ${digits.slice(-4)}`;
    } else if (paymentMethod === 'netbanking') {
      paymentDetail = `${selectedBank} Net Banking`;
    }

    setFormError('');
    const order = placeOrder(selectedAddress, paymentMethod, paymentDetail, promoDiscount);
    setConfirmedOrder(order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white border border-[#D5D9D9] rounded-md p-6 sm:p-8 shadow-sm space-y-5 animate-pw-fade-in">
          <div className="flex items-start gap-3 pb-4 border-b border-[#EAEDED]">
            <CheckCircle2 size={30} className="text-[#007600] shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#007600]">
                Order placed, thank you!
              </h1>
              <p className="text-sm text-[#565959] mt-1">
                Confirmation has been saved to your Orders history. Order ID:{' '}
                <span className="font-semibold text-[#0F1111] tabular-nums">
                  #{confirmedOrder.id}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 bg-[#F8F9FA] rounded-md border border-[#E5E7EB]">
              <p className="text-xs font-bold text-[#565959] mb-1">Shipping to</p>
              <p className="font-semibold text-[#0F1111]">{confirmedOrder.address.fullName}</p>
              <p className="text-xs text-[#565959] mt-0.5 leading-relaxed">
                {formatFullAddressLine(confirmedOrder.address)}, {confirmedOrder.address.city},{' '}
                {confirmedOrder.address.state} – {confirmedOrder.address.pincode}
              </p>
              <p className="text-xs font-semibold text-[#007600] mt-2">
                {confirmedOrder.deliveryEstimate}
              </p>
            </div>
            <div className="p-4 bg-[#F8F9FA] rounded-md border border-[#E5E7EB] tabular-nums">
              <p className="text-xs font-bold text-[#565959] mb-1">Payment Summary</p>
              <p className="text-xs text-[#0F1111] mb-2">{confirmedOrder.paymentDetail}</p>
              <div className="flex justify-between text-xs text-[#565959]">
                <span>Subtotal</span>
                <span>{formatINR(confirmedOrder.subtotal)}</span>
              </div>
              {confirmedOrder.discount > 0 && (
                <div className="flex justify-between text-xs text-[#007600]">
                  <span>Promo savings</span>
                  <span>-{formatINR(confirmedOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#0F1111] mt-2 pt-2 border-t border-[#D5D9D9]">
                <span>Total Paid</span>
                <span>{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateToOrders(confirmedOrder.id)}
              className="px-5 py-2.5 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] font-semibold text-sm cursor-pointer"
            >
              View Order Details
            </button>
            <button
              type="button"
              onClick={navigateHome}
              className="px-5 py-2.5 rounded-md border border-[#D5D9D9] hover:bg-[#F7FAFA] text-[#0F1111] font-semibold text-sm cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white border border-[#D5D9D9] rounded-md p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#0F1111] mb-2">
            Your checkout cart is empty
          </h1>
          <button
            type="button"
            onClick={navigateHome}
            className="mt-3 px-6 py-2 rounded-md bg-[#FFD814] font-semibold text-sm cursor-pointer"
          >
            Return to Pi Wave
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1280px] mx-auto px-3 sm:px-4 py-6">
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#D5D9D9]">
        <div className="flex items-center gap-3">
          <PiWaveLogo variant="dark" size="sm" brandName={storeSettings.brandName} />
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F1111]">
            Checkout ({cartCount} {cartCount === 1 ? 'item' : 'items'})
          </h1>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs text-[#565959]">
          <Lock size={14} className="text-[#007185]" />
          <span className="hidden sm:inline">Secure Checkout</span>
        </div>
      </div>

      {formError && (
        <div className="mb-4 p-3 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-medium text-[#991B1B]">
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Steps */}
        <div className="lg:col-span-8 space-y-5">
          {/* Step 1: Delivery Address */}
          <section className="bg-white border border-[#D5D9D9] rounded-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-bold text-[#0F1111]">
                1. Delivery address
              </h2>
              {user.isSignedIn && (
                <button
                  type="button"
                  onClick={() => {
                    if (addressFormMode !== 'closed') {
                      setAddressFormMode('closed');
                      setEditingAddress(undefined);
                    } else {
                      setEditingAddress(undefined);
                      setAddressFormMode('add');
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#007185] hover:text-[#C7511F] cursor-pointer"
                >
                  <Plus size={14} />{' '}
                  {addressFormMode !== 'closed' ? 'Close form' : 'Add New Address'}
                </button>
              )}
            </div>

            {!user.isSignedIn && (
              <div className="py-8 px-4 text-center border border-dashed border-[#D5D9D9] rounded-md bg-[#FAFAFA] space-y-3">
                <MapPin size={30} className="mx-auto text-[#9CA3AF]" strokeWidth={1.6} />
                <div>
                  <p className="font-display font-bold text-sm text-[#0F1111]">
                    Sign in to add your delivery address
                  </p>
                  <p className="text-xs text-[#565959] mt-1">
                    Please sign in to save and manage your delivery addresses securely.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToAccount('signin')}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#131921] hover:bg-[#232F3E] text-xs font-bold text-white cursor-pointer"
                >
                  Sign in
                </button>
              </div>
            )}

            {user.isSignedIn && addresses.length === 0 && addressFormMode === 'closed' && (
              <div className="py-8 px-4 text-center border border-dashed border-[#D5D9D9] rounded-md bg-[#FAFAFA] space-y-3">
                <MapPin size={30} className="mx-auto text-[#9CA3AF]" strokeWidth={1.6} />
                <div>
                  <p className="font-display font-bold text-sm text-[#0F1111]">
                    No address saved yet
                  </p>
                  <p className="text-xs text-[#565959] mt-1">
                    Add your Indian delivery address to place this order.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddress(undefined);
                    setAddressFormMode('add');
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-xs font-bold text-[#131921] cursor-pointer"
                >
                  <Plus size={14} /> Add New Address
                </button>
              </div>
            )}

            {user.isSignedIn && addresses.length > 0 && (
              <div className="space-y-2.5">
                {addresses.map((addr) => {
                  const active = addr.id === selectedAddress?.id;
                  const isDef = defaultAddress?.id === addr.id;
                  return (
                    <div
                      key={addr.id}
                      className={`p-3.5 rounded-md border transition-colors ${
                        active
                          ? 'border-[#FF9900] bg-[#FFF8EB]'
                          : 'border-[#D5D9D9] hover:bg-[#FAFAFA]'
                      }`}
                    >
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="radio"
                          name="checkout-address"
                          checked={active}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-[#FF9900]"
                        />
                        <div className="text-xs leading-relaxed flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-0.5">
                            <p className="font-bold text-[#0F1111] text-sm">{addr.fullName}</p>
                            {addr.addressType && (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-[#EAEDED] text-[#333333]">
                                {addr.addressType}
                              </span>
                            )}
                            {isDef && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#131921] text-[#FF9900]">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[#333333]">{formatFullAddressLine(addr)}</p>
                          <p className="text-[#333333]">
                            {addr.city}, {addr.state} –{' '}
                            <span className="tabular-nums font-semibold">{addr.pincode}</span>
                          </p>
                          <p className="text-[#565959] tabular-nums">Mobile: +91 {addr.phone}</p>
                        </div>
                      </label>
                      <div className="flex flex-wrap items-center gap-3 mt-2.5 pt-2 border-t border-[#EAEDED] pl-7">
                        {!isDef && (
                          <button
                            type="button"
                            onClick={() => {
                              setDefaultAddress(addr.id);
                              setSelectedAddressId(addr.id);
                            }}
                            className="text-[11px] font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                          >
                            Set as Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddress(addr);
                            setAddressFormMode('edit');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                        >
                          <Pencil size={11} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAddress(addr.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#CC0C39] hover:underline cursor-pointer ml-auto"
                        >
                          <Trash2 size={11} /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {user.isSignedIn && addressFormMode !== 'closed' && (
              <div className="mt-4 pt-4 border-t border-[#EAEDED]">
                <h3 className="font-display font-bold text-sm text-[#131921] mb-3">
                  {addressFormMode === 'edit' ? 'Edit Delivery Address' : 'Add a New Delivery Address'}
                </h3>
                <AddressForm
                  initialAddress={addressFormMode === 'edit' ? editingAddress : undefined}
                  defaultFullName={user.isSignedIn ? user.name : ''}
                  defaultPhone={user.isSignedIn ? user.phone : ''}
                  forceDefaultCheckbox={addresses.length === 0}
                  submitLabel={
                    addressFormMode === 'edit' ? 'Update & Use Address' : 'Save & Use Address'
                  }
                  onCancel={() => {
                    setAddressFormMode('closed');
                    setEditingAddress(undefined);
                  }}
                  onSave={handleSaveAddress}
                />
              </div>
            )}
          </section>

          {/* Step 2: Payment Method */}
          <section className="bg-white border border-[#D5D9D9] rounded-sm p-5">
            <h2 className="font-display text-lg font-bold text-[#0F1111] mb-4">
              2. Select a payment method
            </h2>

            <div className="space-y-3">
              {/* UPI */}
              <div
                className={`p-3.5 rounded-md border transition-colors ${
                  paymentMethod === 'upi'
                    ? 'border-[#FF9900] bg-[#FFF8EB]'
                    : 'border-[#D5D9D9]'
                }`}
              >
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-[#0F1111]">
                  <input
                    type="radio"
                    name="pay-method"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="accent-[#FF9900]"
                  />
                  <Smartphone size={16} className="text-[#007185]" />
                  UPI (Google Pay, PhonePe, Paytm, BHIM)
                </label>
                {paymentMethod === 'upi' && (
                  <div className="mt-3 pl-6 max-w-xs">
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="Enter UPI ID (e.g. name@okhdfcbank)"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    />
                    <p className="text-[11px] text-[#565959] mt-1">
                      Leave blank to complete simulated instant UPI approval.
                    </p>
                  </div>
                )}
              </div>

              {/* Card */}
              <div
                className={`p-3.5 rounded-md border transition-colors ${
                  paymentMethod === 'card'
                    ? 'border-[#FF9900] bg-[#FFF8EB]'
                    : 'border-[#D5D9D9]'
                }`}
              >
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-[#0F1111]">
                  <input
                    type="radio"
                    name="pay-method"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    className="accent-[#FF9900]"
                  />
                  <CreditCard size={16} className="text-[#007185]" />
                  Credit or Debit Card (Visa, Mastercard, RuPay)
                </label>
                {paymentMethod === 'card' && (
                  <div className="mt-3 pl-6 grid grid-cols-2 gap-2.5 max-w-sm">
                    <input
                      type="text"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="Card number (16 digits)"
                      className="col-span-2 px-3 py-2 text-xs bg-white border border-[#D5D9D9] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    />
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="px-3 py-2 text-xs bg-white border border-[#D5D9D9] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    />
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="CVV"
                      className="px-3 py-2 text-xs bg-white border border-[#D5D9D9] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    />
                  </div>
                )}
              </div>

              {/* Net Banking */}
              <div
                className={`p-3.5 rounded-md border transition-colors ${
                  paymentMethod === 'netbanking'
                    ? 'border-[#FF9900] bg-[#FFF8EB]'
                    : 'border-[#D5D9D9]'
                }`}
              >
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-[#0F1111]">
                  <input
                    type="radio"
                    name="pay-method"
                    checked={paymentMethod === 'netbanking'}
                    onChange={() => setPaymentMethod('netbanking')}
                    className="accent-[#FF9900]"
                  />
                  <Building2 size={16} className="text-[#007185]" />
                  Net Banking
                </label>
                {paymentMethod === 'netbanking' && (
                  <div className="mt-3 pl-6 max-w-xs">
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    >
                      {INDIAN_BANKS.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Cash on Delivery */}
              <div
                className={`p-3.5 rounded-md border transition-colors ${
                  paymentMethod === 'cod'
                    ? 'border-[#FF9900] bg-[#FFF8EB]'
                    : 'border-[#D5D9D9]'
                }`}
              >
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-[#0F1111]">
                  <input
                    type="radio"
                    name="pay-method"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="accent-[#FF9900]"
                  />
                  <Wallet size={16} className="text-[#007185]" />
                  Cash on Delivery / Pay on Delivery
                </label>
                {paymentMethod === 'cod' && (
                  <p className="mt-2 pl-6 text-xs text-[#565959]">
                    Pay with cash or UPI QR code when your parcel arrives at your doorstep.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Step 3: Review Items */}
          <section className="bg-white border border-[#D5D9D9] rounded-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-[#0F1111]">
                3. Review items
              </h2>
              <button
                type="button"
                onClick={navigateToCart}
                className="text-xs text-[#007185] hover:underline cursor-pointer"
              >
                Edit cart
              </button>
            </div>
            <ul className="divide-y divide-[#EAEDED] text-xs">
              {cart.map((item) => {
                const p = getProductById(item.productId);
                if (!p) return null;
                return (
                  <li key={item.key} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F1111] truncate">{p.shortTitle}</p>
                      <p className="text-[#565959]">
                        Qty: {item.quantity} · {item.selectedColor}
                        {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                      </p>
                    </div>
                    <span className="font-bold text-[#0F1111] shrink-0 tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-[116px]">
          <div className="bg-white border border-[#D5D9D9] rounded-sm p-5 space-y-4">
            <button
              type="button"
              onClick={handlePlaceOrder}
              className="w-full py-2.5 px-4 rounded-full bg-[#FFA41C] hover:bg-[#FA8900] border border-[#FF8F00] text-[#0F1111] text-sm font-bold transition-colors cursor-pointer"
            >
              Place your order
            </button>
            <p className="text-[11px] text-[#565959] text-center leading-relaxed">
              By placing your order, you agree to Pi Wave's demo terms and simulated checkout confirmation.
            </p>

            <div className="border-t border-[#EAEDED] pt-4 space-y-2 text-xs tabular-nums">
              <h3 className="font-display font-bold text-base text-[#0F1111] mb-2">
                Order Summary
              </h3>
              <div className="flex justify-between">
                <span className="text-[#565959]">Items ({cartCount}):</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#565959]">Delivery:</span>
                <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-[#007600] font-semibold">
                  <span>Promo Discount:</span>
                  <span>-{formatINR(promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-[#B12704] pt-2.5 border-t border-[#EAEDED]">
                <span>Order Total:</span>
                <span>{formatINR(grandTotal)}</span>
              </div>
            </div>

            {/* Promo code input */}
            <form onSubmit={handleApplyPromo} className="border-t border-[#EAEDED] pt-4 space-y-2">
              <label htmlFor="promo-code" className="block text-xs font-semibold text-[#0F1111]">
                {activeCoupons.length > 0
                  ? `Promo code (try ${activeCoupons[0].code})`
                  : 'Promo code'}
              </label>
              <div className="flex gap-2">
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Enter code"
                  className="flex-1 px-3 py-1.5 text-xs border border-[#D5D9D9] rounded-md uppercase focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold border border-[#D5D9D9] bg-[#F0F2F2] hover:bg-[#E3E6E6] rounded-md cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p className={`text-[11px] ${promoDiscount > 0 ? 'text-[#007600]' : 'text-[#565959]'}`}>
                  {promoMessage}
                </p>
              )}
            </form>
          </div>
        </aside>
      </div>
    </main>
  );
};
