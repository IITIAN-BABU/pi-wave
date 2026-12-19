import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Info,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { PREVIEW_GOOGLE_AUTH_MESSAGE, useStore } from '../context/StoreContext';
import type { AccountSection, Address, Order, OrderStatus, PaymentMethod } from '../types';
import { formatFullAddressLine } from '../data/indianStates';
import { formatINR } from '../utils/format';
import { AddressForm } from './AddressForm';
import { PiWaveLogo } from './PiWaveLogo';
import { ProductVisual } from './ProductVisual';
import { UserAvatar } from './UserAvatar';

const GoogleGIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

interface AccountOrdersPageProps {
  mode: 'account' | 'orders';
  highlightedOrderId?: string;
  initialTab?: 'signin' | 'signup';
  initialSection?: AccountSection;
}

type AuthScreen = 'signin' | 'signup' | 'forgot';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net Banking',
  cod: 'Cash on Delivery',
};

function getOrderStatusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
    case 'Shipped':
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    case 'Cancelled':
      return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
    case 'Preparing Dispatch':
    case 'Confirmed':
      return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    default:
      return 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]';
  }
}

const NAV_ITEMS: { id: AccountSection; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
  { id: 'orders', label: 'My Orders', icon: <Package size={17} /> },
  { id: 'addresses', label: 'Saved Addresses', icon: <MapPin size={17} /> },
  { id: 'profile', label: 'Profile Settings', icon: <Settings size={17} /> },
];

export const AccountOrdersPage: React.FC<AccountOrdersPageProps> = ({
  mode,
  highlightedOrderId,
  initialTab,
  initialSection,
}) => {
  const {
    user,
    isAdmin,
    authReady,
    getProductById,
    storeSettings,
    cartCount,
    signInWithEmail,
    signInWithGoogle,
    signUpWithEmail,
    sendPasswordReset,
    updateUserProfile,
    signOut,
    addresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    orders,
    navigateHome,
    navigateToCart,
    navigateToProduct,
    addToCart,
    navigateToAccount,
    navigateToAdmin,
  } = useStore();

  // Auth form state
  const [authScreen, setAuthScreen] = useState<AuthScreen>(initialTab ?? 'signin');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [resetEmail, setResetEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Dashboard state
  const [activeSection, setActiveSection] = useState<AccountSection>(
    mode === 'orders' ? 'orders' : initialSection ?? 'overview'
  );
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>(() =>
    highlightedOrderId ? { [highlightedOrderId]: true } : {}
  );

  // Address modal state
  const [isAddressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | undefined>(undefined);

  // Profile form state
  const [profileName, setProfileName] = useState(user.name);
  const [profilePhone, setProfilePhone] = useState(user.phone);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const isBusy = submitting || googleLoading;

  useEffect(() => {
    if (initialTab) {
      setAuthScreen(initialTab);
      setAuthError('');
      setFieldErrors({});
      setResetSuccess('');
    }
  }, [initialTab]);

  useEffect(() => {
    if (mode === 'orders') {
      setActiveSection('orders');
    } else if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [mode, initialSection]);

  useEffect(() => {
    if (highlightedOrderId) {
      setExpandedOrderIds((prev) => ({ ...prev, [highlightedOrderId]: true }));
    }
  }, [highlightedOrderId]);

  useEffect(() => {
    setProfileName(user.name);
    setProfilePhone(user.phone);
  }, [user.name, user.phone, user.uid]);

  const switchAuthScreen = (next: AuthScreen) => {
    setAuthScreen(next);
    setAuthError('');
    setFieldErrors({});
    setResetSuccess('');
    if (next === 'forgot') {
      setResetEmail(emailInput.trim());
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setFieldErrors({});
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in failed. Please try again.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const errors: Record<string, string> = {};
    const cleanEmail = emailInput.trim();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!passwordInput) {
      errors.password = 'Enter your password.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await signInWithEmail(cleanEmail, passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const errors: Record<string, string> = {};
    const cleanName = nameInput.trim();
    const cleanEmail = emailInput.trim();
    if (cleanName.length < 2) {
      errors.name = 'Enter your full name.';
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = 'Enter a valid email address.';
    }
    if (passwordInput.length < 6) {
      errors.password = 'Use at least 6 characters.';
    }
    if (confirmPasswordInput !== passwordInput) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await signUpWithEmail(cleanName, cleanEmail, passwordInput);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setResetSuccess('');
    const cleanEmail = resetEmail.trim();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setFieldErrors({ resetEmail: 'Enter a valid email address.' });
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await sendPasswordReset(cleanEmail);
      setResetSuccess('Password reset link sent to your email.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddress(undefined);
    setAddressModalOpen(true);
  };

  const openEditAddress = (address: Address) => {
    setEditingAddress(address);
    setAddressModalOpen(true);
  };

  const handleSaveAddress = (data: Omit<Address, 'id'>) => {
    if (editingAddress) {
      updateAddress(editingAddress.id, data);
    } else {
      addAddress(data);
    }
    setAddressModalOpen(false);
    setEditingAddress(undefined);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const cleanName = profileName.trim();
    const cleanPhone = profilePhone.replace(/\D/g, '').slice(-10);

    if (cleanName.length < 2) {
      setProfileError('Please enter your full name.');
      return;
    }
    if (cleanPhone && !MOBILE_REGEX.test(cleanPhone)) {
      setProfileError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setProfileSaving(true);
    try {
      await updateUserProfile(cleanName, cleanPhone);
      setProfileSuccess('Your profile has been updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const toggleOrderDetails = (orderId: string) => {
    setExpandedOrderIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const renderOrderCard = (order: Order) => {
    const isExpanded = Boolean(expandedOrderIds[order.id]);
    const isHighlighted = order.id === highlightedOrderId;
    const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
      <div
        key={order.id}
        className={`bg-white rounded-xl border transition-shadow ${
          isHighlighted
            ? 'border-[#FF9900] ring-2 ring-[#FF9900]/20 shadow-sm'
            : 'border-[#E5E7EB] hover:shadow-sm'
        }`}
      >
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold text-[#111827] tabular-nums">
                Order #{order.id}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getOrderStatusStyle(
                  order.status
                )}`}
              >
                {order.status}
              </span>
            </div>
            <p className="text-xs text-[#6B7280]">
              Placed on {order.placedAt} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <div className="sm:text-right">
              <p className="text-[11px] text-[#6B7280]">Total</p>
              <p className="text-base font-bold text-[#111827] tabular-nums">
                {formatINR(order.total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleOrderDetails(order.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D1D5DB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExpanded ? 'Hide Details' : 'View Details'}
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="border-t border-[#F3F4F6] bg-[#FAFAFB] rounded-b-xl p-4 sm:p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white rounded-lg border border-[#E5E7EB] p-3.5 space-y-1">
                <p className="font-semibold text-[#111827] uppercase tracking-wide text-[10px]">
                  Shipping Address
                </p>
                <p className="font-semibold text-[#1F2937] pt-0.5">{order.address.fullName}</p>
                <p className="text-[#4B5563] leading-relaxed">
                  {formatFullAddressLine(order.address)}
                </p>
                {order.address.phone && (
                  <p className="text-[#6B7280] tabular-nums">Phone: +91 {order.address.phone}</p>
                )}
              </div>

              <div className="bg-white rounded-lg border border-[#E5E7EB] p-3.5 space-y-1">
                <p className="font-semibold text-[#111827] uppercase tracking-wide text-[10px]">
                  Payment & Delivery
                </p>
                <p className="text-[#1F2937] pt-0.5">
                  <span className="font-semibold">{PAYMENT_LABELS[order.paymentMethod]}</span>
                  {order.paymentDetail ? ` · ${order.paymentDetail}` : ''}
                </p>
                <p className="text-[#6B7280]">Delivery estimate: {order.deliveryEstimate}</p>
                <p className="text-[#6B7280] tabular-nums">
                  Subtotal {formatINR(order.subtotal)}
                  {order.discount > 0 ? ` · Discount -${formatINR(order.discount)}` : ''}
                  {order.deliveryFee > 0 ? ` · Shipping ${formatINR(order.deliveryFee)}` : ' · Free shipping'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wide">
                Items in this order
              </p>
              <div className="divide-y divide-[#F3F4F6] bg-white border border-[#E5E7EB] rounded-lg">
                {order.items.map((item) => {
                  const product = getProductById(item.productId);
                  return (
                    <div
                      key={item.key}
                      className="p-3 sm:p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] overflow-hidden shrink-0">
                          {product ? (
                            <ProductVisual product={product} compact className="w-full h-full" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#9CA3AF]">
                              <Package size={18} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          {product ? (
                            <button
                              type="button"
                              onClick={() => navigateToProduct(product.id)}
                              className="text-xs sm:text-sm font-medium text-[#111827] hover:text-[#FF9900] truncate block text-left cursor-pointer"
                            >
                              {product.title}
                            </button>
                          ) : (
                            <p className="text-xs sm:text-sm font-medium text-[#111827] truncate">
                              Product #{item.productId}
                            </p>
                          )}
                          <p className="text-xs text-[#6B7280] tabular-nums">
                            Qty: {item.quantity} · {formatINR(item.unitPrice)}
                            {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                            {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                          </p>
                        </div>
                      </div>

                      {product && (
                        <button
                          type="button"
                          onClick={() =>
                            addToCart(
                              product.id,
                              1,
                              item.selectedColor || undefined,
                              item.selectedSize || undefined,
                              false
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#131921] shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw size={12} /> Buy it again
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Loading auth state briefly before showing sign-in card
  if (mode === 'account' && !user.isSignedIn && !authReady) {
    return (
      <main className="min-h-[60vh] bg-[#F3F4F6] flex items-center justify-center p-6">
        <Loader2 size={26} className="animate-spin text-[#131921]" />
      </main>
    );
  }

  // =========================================================================
  // 1. MINIMAL SIGN-IN / SIGN-UP / FORGOT PASSWORD SCREEN
  // =========================================================================
  if (mode === 'account' && !user.isSignedIn) {
    return (
      <main className="min-h-[72vh] bg-[#F3F4F6] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px] bg-white border border-[#E5E7EB] rounded-xl shadow-sm p-7 sm:p-8 animate-pw-fade-in">
          <div className="flex justify-center mb-6">
            <PiWaveLogo variant="dark" size="md" brandName={storeSettings.brandName} />
          </div>

          <h1 className="text-xl font-bold text-[#111827] text-center mb-6">
            {authScreen === 'signin'
              ? 'Sign in'
              : authScreen === 'signup'
              ? 'Create account'
              : 'Reset password'}
          </h1>

          {authError && (
            <div
              role={authError === PREVIEW_GOOGLE_AUTH_MESSAGE ? 'status' : 'alert'}
              className={`mb-4 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-relaxed ${
                authError === PREVIEW_GOOGLE_AUTH_MESSAGE
                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              {authError === PREVIEW_GOOGLE_AUTH_MESSAGE ? (
                <Info size={15} className="shrink-0 mt-0.5 text-[#D97706]" />
              ) : (
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
              )}
              <span>{authError}</span>
            </div>
          )}

          {resetSuccess && (
            <div className="mb-4 flex items-start gap-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2.5 text-xs text-[#047857]">
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
              <span>{resetSuccess}</span>
            </div>
          )}

          {authScreen !== 'forgot' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isBusy}
                className="w-full h-11 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] text-sm font-medium text-[#1F2937] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 size={17} className="animate-spin text-[#4B5563]" />
                ) : (
                  <GoogleGIcon />
                )}
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#E5E7EB]" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                  OR
                </span>
                <span className="h-px flex-1 bg-[#E5E7EB]" />
              </div>
            </>
          )}

          {authScreen === 'signin' && (
            <form onSubmit={handleSignInSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="you@example.com"
                  disabled={isBusy}
                  className={`w-full h-11 px-3.5 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                    fieldErrors.email ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-[#374151]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchAuthScreen('forgot')}
                    className="text-xs font-medium text-[#4B5563] hover:text-[#131921] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                    }}
                    placeholder="Enter your password"
                    disabled={isBusy}
                    className={`w-full h-11 pl-3.5 pr-10 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                      fieldErrors.password ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full h-11 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                <span>Sign in</span>
              </button>
            </form>
          )}

          {authScreen === 'signup' && (
            <form onSubmit={handleSignUpSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="signup-name"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="Your full name"
                  disabled={isBusy}
                  className={`w-full h-11 px-3.5 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                    fieldErrors.name ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                  }`}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="you@example.com"
                  disabled={isBusy}
                  className={`w-full h-11 px-3.5 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                    fieldErrors.email ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                    }}
                    placeholder="Min. 6 characters"
                    disabled={isBusy}
                    className={`w-full h-11 pl-3.5 pr-10 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                      fieldErrors.password ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="signup-confirm"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="signup-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPasswordInput}
                    onChange={(e) => {
                      setConfirmPasswordInput(e.target.value);
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                      }
                    }}
                    placeholder="Re-enter password"
                    disabled={isBusy}
                    className={`w-full h-11 pl-3.5 pr-10 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                      fieldErrors.confirmPassword ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full h-11 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                <span>Create account</span>
              </button>
            </form>
          )}

          {authScreen === 'forgot' && (
            <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value);
                    if (fieldErrors.resetEmail) setFieldErrors((p) => ({ ...p, resetEmail: '' }));
                  }}
                  placeholder="you@example.com"
                  disabled={submitting}
                  className={`w-full h-11 px-3.5 rounded-lg border text-sm text-[#111827] bg-white focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921] transition-colors ${
                    fieldErrors.resetEmail ? 'border-[#DC2626]' : 'border-[#D1D5DB]'
                  }`}
                />
                {fieldErrors.resetEmail && (
                  <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.resetEmail}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                <span>Send reset link</span>
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-[#6B7280]">
            {authScreen === 'signin' && (
              <>
                New to Pi Wave?{' '}
                <button
                  type="button"
                  onClick={() => switchAuthScreen('signup')}
                  className="font-semibold text-[#131921] hover:text-[#FF9900] hover:underline cursor-pointer"
                >
                  Create account
                </button>
              </>
            )}
            {authScreen === 'signup' && (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchAuthScreen('signin')}
                  className="font-semibold text-[#131921] hover:text-[#FF9900] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
            {authScreen === 'forgot' && (
              <button
                type="button"
                onClick={() => switchAuthScreen('signin')}
                className="font-semibold text-[#131921] hover:text-[#FF9900] hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </p>
        </div>
      </main>
    );
  }

  // =========================================================================
  // 2. GUEST ORDERS VIEW (when signed out and viewing /orders)
  // =========================================================================
  if (mode === 'orders' && !user.isSignedIn) {
    return (
      <main className="max-w-[920px] mx-auto px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl font-bold text-[#111827]">My Orders</h1>
          <button
            type="button"
            onClick={() => navigateToAccount('signin')}
            className="px-4 py-2 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Sign in
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto">
              <Package size={22} />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#111827]">No orders yet</h2>
              <p className="text-sm text-[#6B7280]">
                Sign in to view your order history or start shopping.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={navigateHome}
                className="px-5 py-2.5 rounded-lg bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] text-sm font-semibold transition-colors cursor-pointer"
              >
                Start Shopping
              </button>
              <button
                type="button"
                onClick={() => navigateToAccount('signin')}
                className="px-5 py-2.5 rounded-lg border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] text-sm font-semibold transition-colors cursor-pointer"
              >
                Sign in
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">{orders.map(renderOrderCard)}</div>
        )}
      </main>
    );
  }

  // =========================================================================
  // 3. LOGGED-IN ACCOUNT DASHBOARD
  // =========================================================================
  return (
    <main className="max-w-[1160px] mx-auto px-4 py-6 sm:py-9">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-[#F3F4F6] flex flex-col items-center text-center">
            <UserAvatar
              name={user.name}
              email={user.email}
              photoURL={user.photoURL}
              size="lg"
            />
            <h2 className="mt-3 text-base font-bold text-[#111827] truncate w-full">
              {user.name}
            </h2>
            <p className="text-xs text-[#6B7280] truncate w-full">{user.email}</p>
            <span className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F4F6] text-[#4B5563]">
              {isAdmin ? 'Admin' : 'Member'}
            </span>
          </div>

          <nav aria-label="Account sections" className="p-2.5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#131921] text-white'
                      : 'text-[#374151] hover:bg-[#F3F4F6]'
                  }`}
                >
                  <span className={isActive ? 'text-[#FF9900]' : 'text-[#6B7280]'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}

            {isAdmin && (
              <button
                type="button"
                onClick={navigateToAdmin}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-[#131921] bg-[#FFF8EB] hover:bg-[#FFEFD0] transition-colors cursor-pointer mt-1"
              >
                <ShieldCheck size={17} className="text-[#D97706]" />
                <span>Admin Panel</span>
              </button>
            )}
          </nav>

          <div className="p-2.5 border-t border-[#F3F4F6]">
            <button
              type="button"
              onClick={() => void signOut()}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            >
              <LogOut size={17} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Mobile Header Card + Horizontal Tabs */}
        <div className="lg:hidden w-full space-y-3">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar
                name={user.name}
                email={user.email}
                photoURL={user.photoURL}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#111827] truncate">{user.name}</p>
                <p className="text-xs text-[#6B7280] truncate">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] text-xs font-semibold shrink-0 cursor-pointer"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#131921] text-white border-[#131921]'
                      : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={navigateToAdmin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 bg-[#FFF8EB] text-[#131921] border border-[#FDE68A] cursor-pointer"
              >
                <ShieldCheck size={14} className="text-[#D97706]" /> Admin Panel
              </button>
            )}
          </div>
        </div>

        {/* Main Active Section */}
        <section className="flex-1 w-full min-w-0">
          {/* OVERVIEW */}
          {activeSection === 'overview' && (
            <div className="space-y-6 animate-pw-fade-in">
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
                <h1 className="text-xl font-bold text-[#111827]">
                  Welcome back, {user.name.trim().split(' ')[0] || 'Member'}
                </h1>
                <p className="text-sm text-[#6B7280] mt-1">
                  Manage your orders, delivery addresses, and account details.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveSection('orders')}
                  className="bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-xl p-5 text-left transition-all hover:shadow-sm cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6B7280]">Total Orders</span>
                    <Package size={18} className="text-[#FF9900]" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
                    {orders.length}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSection('addresses')}
                  className="bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-xl p-5 text-left transition-all hover:shadow-sm cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6B7280]">Saved Addresses</span>
                    <MapPin size={18} className="text-[#FF9900]" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
                    {addresses.length}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={navigateToCart}
                  className="bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-xl p-5 text-left transition-all hover:shadow-sm cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6B7280]">Cart Items</span>
                    <ShoppingCart size={18} className="text-[#FF9900]" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-[#111827] tabular-nums">
                    {cartCount}
                  </p>
                </button>
              </div>

              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
                <h2 className="text-sm font-bold text-[#111827] mb-4">Quick Actions</h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={navigateHome}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <ShoppingBag size={16} /> Continue Shopping
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('orders')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Package size={16} /> View Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('addresses')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D1D5DB] hover:bg-[#F9FAFB] text-[#111827] text-sm font-medium transition-colors cursor-pointer"
                  >
                    <MapPin size={16} /> Manage Addresses
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={navigateToAdmin}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFF8EB] hover:bg-[#FFEFD0] border border-[#FDE68A] text-[#131921] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <ShieldCheck size={16} className="text-[#D97706]" /> Open Admin Panel
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MY ORDERS */}
          {activeSection === 'orders' && (
            <div className="space-y-4 animate-pw-fade-in">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-[#111827]">My Orders</h1>
                <span className="text-xs text-[#6B7280] tabular-nums">
                  {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>

              {orders.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#E5E7EB] p-12 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto">
                    <Package size={22} />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-[#111827]">No orders yet</h2>
                    <p className="text-sm text-[#6B7280]">
                      Orders you place will show up here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={navigateHome}
                    className="px-5 py-2.5 rounded-lg bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-4">{orders.map(renderOrderCard)}</div>
              )}
            </div>
          )}

          {/* SAVED ADDRESSES */}
          {activeSection === 'addresses' && (
            <div className="space-y-4 animate-pw-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-[#111827]">Saved Addresses</h1>
                <button
                  type="button"
                  onClick={openAddAddress}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus size={16} /> Add New Address
                </button>
              </div>

              {addresses.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#E5E7EB] p-12 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto">
                    <MapPin size={22} />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-[#111827]">No address saved yet</h2>
                    <p className="text-sm text-[#6B7280]">
                      Add a delivery address for faster checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddAddress}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Plus size={16} /> Add New Address
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                        addr.isDefault ? 'border-[#131921] ring-1 ring-[#131921]/10' : 'border-[#E5E7EB]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4B5563] bg-[#F3F4F6] px-2 py-0.5 rounded">
                            {addr.addressType || 'Home'}
                          </span>
                          {addr.isDefault && (
                            <span className="text-[11px] font-semibold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-[#111827] pt-1">{addr.fullName}</p>
                        <p className="text-xs text-[#4B5563] leading-relaxed">
                          {formatFullAddressLine(addr)}
                        </p>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          Mobile: +91 {addr.phone}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#F3F4F6] text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => openEditAddress(addr)}
                          className="inline-flex items-center gap-1 text-[#131921] hover:text-[#FF9900] cursor-pointer"
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAddress(addr.id)}
                          className="inline-flex items-center gap-1 text-[#DC2626] hover:underline cursor-pointer"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => setDefaultAddress(addr.id)}
                            className="ml-auto text-[#4B5563] hover:text-[#131921] hover:underline cursor-pointer"
                          >
                            Set as Default
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE SETTINGS */}
          {activeSection === 'profile' && (
            <div className="max-w-xl space-y-4 animate-pw-fade-in">
              <h1 className="text-xl font-bold text-[#111827]">Profile Settings</h1>

              <form
                onSubmit={handleProfileSubmit}
                className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5"
              >
                {profileError && (
                  <div className="flex items-start gap-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2.5 text-xs text-[#B91C1C]">
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{profileError}</span>
                  </div>
                )}

                {profileSuccess && (
                  <div className="flex items-start gap-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2.5 text-xs text-[#047857]">
                    <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                    <span>{profileSuccess}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-medium text-[#374151] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={profileName}
                    onChange={(e) => {
                      setProfileName(e.target.value);
                      setProfileError('');
                      setProfileSuccess('');
                    }}
                    placeholder="Your full name"
                    disabled={profileSaving}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D1D5DB] text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-xs font-medium text-[#374151] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full h-11 px-3.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] text-sm text-[#6B7280] cursor-not-allowed"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-phone"
                    className="block text-xs font-medium text-[#374151] mb-1.5"
                  >
                    Mobile Number
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-[#D1D5DB] bg-[#F9FAFB] text-sm font-medium text-[#4B5563]">
                      +91
                    </span>
                    <input
                      id="profile-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={profilePhone}
                      onChange={(e) => {
                        setProfilePhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        setProfileError('');
                        setProfileSuccess('');
                      }}
                      placeholder="10-digit mobile number"
                      disabled={profileSaving}
                      className="flex-1 h-11 px-3.5 rounded-r-lg border border-[#D1D5DB] text-sm text-[#111827] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#131921]/15 focus:border-[#131921]"
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-lg bg-[#131921] hover:bg-[#232F3E] text-white text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {profileSaving && <Loader2 size={16} className="animate-spin" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => {
              setAddressModalOpen(false);
              setEditingAddress(undefined);
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-xl shadow-2xl overflow-hidden animate-pw-fade-in">
            <div className="bg-[#F9FAFB] border-b border-[#E5E7EB] px-5 py-3.5 flex items-center justify-between shrink-0">
              <h2 className="font-bold text-base text-[#111827]">
                {editingAddress ? 'Edit Address' : 'Add New Address'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAddressModalOpen(false);
                  setEditingAddress(undefined);
                }}
                aria-label="Close modal"
                className="p-1 rounded-md text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <AddressForm
                initialAddress={editingAddress}
                defaultFullName={user.name}
                defaultPhone={user.phone}
                forceDefaultCheckbox={addresses.length === 0}
                submitLabel={editingAddress ? 'Update Address' : 'Save Address'}
                onCancel={() => {
                  setAddressModalOpen(false);
                  setEditingAddress(undefined);
                }}
                onSave={handleSaveAddress}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
