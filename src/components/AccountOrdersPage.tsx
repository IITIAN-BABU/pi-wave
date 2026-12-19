import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import { PiWaveLogo } from './PiWaveLogo';
import { ProductVisual } from './ProductVisual';

interface AccountOrdersPageProps {
  mode: 'account' | 'orders';
  highlightedOrderId?: string;
  initialTab?: 'signin' | 'signup';
}

type AuthScreen = 'signin' | 'signup' | 'forgot';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AccountOrdersPage: React.FC<AccountOrdersPageProps> = ({
  mode,
  highlightedOrderId,
  initialTab,
}) => {
  const {
    user,
    isAdmin,
    authReady,
    getProductById,
    storeSettings,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    signOut,
    addresses,
    orders,
    navigateHome,
    navigateToProduct,
    addToCart,
    navigateToOrders,
    navigateToAccount,
    navigateToAdmin,
  } = useStore();

  const [authScreen, setAuthScreen] = useState<AuthScreen>(initialTab ?? 'signin');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [resetEmail, setResetEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  useEffect(() => {
    if (initialTab) {
      setAuthScreen(initialTab);
      setAuthError('');
      setFieldErrors({});
      setResetSuccess('');
    }
  }, [initialTab]);

  const switchScreen = (next: AuthScreen) => {
    setAuthScreen(next);
    setAuthError('');
    setFieldErrors({});
    setResetSuccess('');
    if (next === 'forgot' && emailInput.trim()) {
      setResetEmail(emailInput.trim());
    }
  };

  const validateSignIn = (): boolean => {
    const errors: Record<string, string> = {};
    if (!emailInput.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!EMAIL_REGEX.test(emailInput.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!passwordInput) {
      errors.password = 'Please enter your password.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateSignUp = (): boolean => {
    const errors: Record<string, string> = {};
    if (!nameInput.trim()) {
      errors.name = 'Please enter your full name.';
    } else if (nameInput.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }
    if (phoneInput.trim() && !/^\d{10}$/.test(phoneInput.trim())) {
      errors.phone = 'Enter a valid 10-digit Indian mobile number or leave blank.';
    }
    if (!emailInput.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!EMAIL_REGEX.test(emailInput.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!passwordInput) {
      errors.password = 'Please create a password.';
    } else if (passwordInput.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (!confirmPasswordInput) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPasswordInput !== passwordInput) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!validateSignIn()) return;

    setSubmitting(true);
    try {
      await signInWithEmail(emailInput, passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Incorrect email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!validateSignUp()) return;

    setSubmitting(true);
    try {
      await signUpWithEmail(nameInput, emailInput, passwordInput, phoneInput);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not create your account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setResetSuccess('');
    const target = resetEmail.trim();
    if (!target || !EMAIL_REGEX.test(target)) {
      setFieldErrors({ resetEmail: 'Please enter a valid email address.' });
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      await sendPasswordReset(target);
      setResetSuccess(
        `Password reset link sent to ${target}. Please check your inbox and spam folder.`
      );
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not send reset email. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const clearFieldError = (field: string) => {
    if (!fieldErrors[field]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Dedicated centered Amazon-style Sign In / Sign Up / Forgot Password page when signed out
  if (mode === 'account' && !user.isSignedIn) {
    return (
      <main className="min-h-[calc(100vh-220px)] bg-[#EAEDED] flex flex-col items-center justify-center px-4 py-10 sm:py-12">
        <button
          type="button"
          onClick={navigateHome}
          className="mb-6 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9900] rounded-sm"
          aria-label="Go to Pi Wave home"
        >
          <PiWaveLogo variant="dark" size="lg" brandName={storeSettings.brandName} />
        </button>

        <div className="w-full max-w-[420px] bg-white border border-[#D5D9D9] rounded-lg shadow-sm overflow-hidden animate-pw-fade-in">
          {/* Top Navy Accent Strip */}
          <div className="h-1 bg-gradient-to-r from-[#131921] via-[#FF9900] to-[#F3A847]" />

          <div className="p-6 sm:p-7">
            {!authReady ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-sm text-[#565959]">
                <Loader2 size={22} className="animate-spin text-[#FF9900]" />
                <span>Loading your account...</span>
              </div>
            ) : authScreen === 'forgot' ? (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#131921]">
                    Password assistance
                  </h1>
                  <p className="text-xs text-[#565959] mt-1 leading-relaxed">
                    Enter the email address associated with your Pi Wave account and we will send you a link to reset your password.
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]"
                  >
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {resetSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2 p-3 rounded-md bg-[#ECFDF5] border border-[#6EE7B7] text-xs text-[#065F46]"
                  >
                    <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                    <span>{resetSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleForgotSubmit} noValidate className="space-y-4 text-xs">
                  <div>
                    <label
                      htmlFor="pw-reset-email"
                      className="block font-bold text-[#0F1111] mb-1"
                    >
                      Email address
                    </label>
                    <input
                      id="pw-reset-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.in"
                      value={resetEmail}
                      onChange={(e) => {
                        setResetEmail(e.target.value);
                        clearFieldError('resetEmail');
                      }}
                      className={`w-full px-3 py-2.5 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                        fieldErrors.resetEmail ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                      }`}
                    />
                    {fieldErrors.resetEmail && (
                      <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                        {fieldErrors.resetEmail}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] disabled:opacity-60 disabled:cursor-not-allowed text-sm font-bold text-[#131921] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {submitting && <Loader2 size={16} className="animate-spin" />}
                    {submitting ? 'Sending link...' : 'Send reset link'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => switchScreen('signin')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                >
                  <ArrowLeft size={13} /> Back to Sign In
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Smooth Tab Switcher */}
                <div
                  role="tablist"
                  aria-label="Account authentication mode"
                  className="grid grid-cols-2 gap-1 p-1 bg-[#F0F2F2] rounded-md text-xs font-bold"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authScreen === 'signin'}
                    onClick={() => switchScreen('signin')}
                    className={`py-2 rounded transition-all cursor-pointer ${
                      authScreen === 'signin'
                        ? 'bg-white text-[#131921] shadow-sm'
                        : 'text-[#565959] hover:text-[#131921]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authScreen === 'signup'}
                    onClick={() => switchScreen('signup')}
                    className={`py-2 rounded transition-all cursor-pointer ${
                      authScreen === 'signup'
                        ? 'bg-white text-[#131921] shadow-sm'
                        : 'text-[#565959] hover:text-[#131921]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <div>
                  <h1 className="font-display text-2xl font-bold text-[#131921]">
                    {authScreen === 'signin' ? 'Sign in' : 'Create account'}
                  </h1>
                  <p className="text-xs text-[#565959] mt-1">
                    {authScreen === 'signin'
                      ? 'Access your saved addresses, synced cart, and orders.'
                      : 'Join Pi Wave India for faster checkout and order tracking.'}
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]"
                  >
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {authScreen === 'signin' ? (
                  <form onSubmit={handleSignInSubmit} noValidate className="space-y-4 text-xs">
                    <div>
                      <label
                        htmlFor="pw-signin-email"
                        className="block font-bold text-[#0F1111] mb-1"
                      >
                        Email address
                      </label>
                      <input
                        id="pw-signin-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.in"
                        value={emailInput}
                        onChange={(e) => {
                          setEmailInput(e.target.value);
                          clearFieldError('email');
                        }}
                        className={`w-full px-3 py-2.5 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                          fieldErrors.email ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="pw-signin-password"
                          className="block font-bold text-[#0F1111]"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => switchScreen('forgot')}
                          className="text-[11px] font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="pw-signin-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={passwordInput}
                          onChange={(e) => {
                            setPasswordInput(e.target.value);
                            clearFieldError('password');
                          }}
                          className={`w-full pl-3 pr-10 py-2.5 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                            fieldErrors.password ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#565959] hover:text-[#0F1111] cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] disabled:opacity-60 disabled:cursor-not-allowed text-sm font-bold text-[#131921] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {submitting && <Loader2 size={16} className="animate-spin" />}
                      {submitting ? 'Signing in...' : 'Sign in to Pi Wave'}
                    </button>

                    <div className="pt-3 border-t border-[#EAEDED] text-center space-y-2.5">
                      <p className="text-[11px] text-[#565959]">New to Pi Wave?</p>
                      <button
                        type="button"
                        onClick={() => switchScreen('signup')}
                        className="w-full py-2 px-4 rounded-md bg-[#F0F2F2] hover:bg-[#E3E6E6] border border-[#D5D9D9] text-xs font-bold text-[#0F1111] transition-colors cursor-pointer"
                      >
                        Create your Pi Wave account
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleSignUpSubmit} noValidate className="space-y-3.5 text-xs">
                    <div>
                      <label
                        htmlFor="pw-signup-name"
                        className="block font-bold text-[#0F1111] mb-1"
                      >
                        Full name
                      </label>
                      <input
                        id="pw-signup-name"
                        type="text"
                        autoComplete="name"
                        placeholder="First and last name"
                        value={nameInput}
                        onChange={(e) => {
                          setNameInput(e.target.value);
                          clearFieldError('name');
                        }}
                        className={`w-full px-3 py-2 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                          fieldErrors.name ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pw-signup-phone"
                        className="block font-bold text-[#0F1111] mb-1"
                      >
                        Mobile number{' '}
                        <span className="font-normal text-[#565959]">(optional)</span>
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-2.5 text-xs font-semibold text-[#565959] bg-[#F0F2F2] border border-r-0 border-[#888C8C] rounded-l-md tabular-nums">
                          +91
                        </span>
                        <input
                          id="pw-signup-phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="10-digit mobile number"
                          value={phoneInput}
                          onChange={(e) => {
                            setPhoneInput(e.target.value.replace(/\D/g, ''));
                            clearFieldError('phone');
                          }}
                          className={`flex-1 min-w-0 px-3 py-2 text-sm bg-white border rounded-r-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                            fieldErrors.phone ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                          }`}
                        />
                      </div>
                      {fieldErrors.phone && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pw-signup-email"
                        className="block font-bold text-[#0F1111] mb-1"
                      >
                        Email address
                      </label>
                      <input
                        id="pw-signup-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.in"
                        value={emailInput}
                        onChange={(e) => {
                          setEmailInput(e.target.value);
                          clearFieldError('email');
                        }}
                        className={`w-full px-3 py-2 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                          fieldErrors.email ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pw-signup-password"
                        className="block font-bold text-[#0F1111] mb-1"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="pw-signup-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="At least 6 characters"
                          value={passwordInput}
                          onChange={(e) => {
                            setPasswordInput(e.target.value);
                            clearFieldError('password');
                          }}
                          className={`w-full pl-3 pr-10 py-2 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                            fieldErrors.password ? 'border-[#CC0C39]' : 'border-[#888C8C]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#565959] hover:text-[#0F1111] cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pw-signup-confirm"
                        className="block font-bold text-[#0F1111] mb-1"
                      >
                        Confirm password
                      </label>
                      <div className="relative">
                        <input
                          id="pw-signup-confirm"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Re-enter your password"
                          value={confirmPasswordInput}
                          onChange={(e) => {
                            setConfirmPasswordInput(e.target.value);
                            clearFieldError('confirmPassword');
                          }}
                          className={`w-full pl-3 pr-10 py-2 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] ${
                            fieldErrors.confirmPassword
                              ? 'border-[#CC0C39]'
                              : 'border-[#888C8C]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#565959] hover:text-[#0F1111] cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <p className="mt-1 text-[11px] text-[#CC0C39] font-medium">
                          {fieldErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 mt-1 rounded-md bg-[#FF9900] hover:bg-[#F3A847] disabled:opacity-60 disabled:cursor-not-allowed text-sm font-bold text-[#131921] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {submitting && <Loader2 size={16} className="animate-spin" />}
                      {submitting ? 'Creating account...' : 'Create your Pi Wave account'}
                    </button>

                    <p className="text-[11px] text-[#565959] text-center pt-2">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchScreen('signin')}
                        className="font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                      >
                        Sign in
                      </button>
                    </p>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="mt-5 text-[11px] text-[#565959] flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-[#007185]" />
          <span>Guest cart items merge automatically when you sign in.</span>
        </p>
        <button
          type="button"
          onClick={navigateHome}
          className="mt-3 text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
        >
          Continue shopping on Pi Wave
        </button>
      </main>
    );
  }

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
          onClick={() => navigateToAccount()}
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
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="font-display text-2xl font-bold text-[#0F1111]">
              Your Orders
            </h1>
            {!user.isSignedIn && (
              <button
                type="button"
                onClick={() => navigateToAccount('signin')}
                className="text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
              >
                Sign in to sync orders across devices
              </button>
            )}
          </div>

          {orders.length === 0 ? (
            <div className="bg-white border border-[#D5D9D9] rounded-sm p-10 text-center space-y-2">
              <Package size={38} className="mx-auto text-[#9CA3AF]" />
              <p className="text-sm text-[#565959]">
                {user.isSignedIn
                  ? "You haven't placed any orders yet."
                  : 'No guest orders in this browser yet. Sign in to view your saved orders.'}
              </p>
              {!user.isSignedIn && (
                <button
                  type="button"
                  onClick={() => navigateToAccount('signin')}
                  className="mt-2 px-5 py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-semibold text-[#0F1111] cursor-pointer"
                >
                  Sign in / Create Account
                </button>
              )}
            </div>
          ) : (
            orders.map((order) => {
              const isHighlighted = order.id === highlightedOrderId;
              return (
                <article
                  key={order.id}
                  className={`bg-white rounded-md border overflow-hidden ${
                    isHighlighted
                      ? 'border-[#FF9900] ring-2 ring-[#FF9900]/30'
                      : 'border-[#D5D9D9]'
                  }`}
                >
                  <div className="bg-[#F0F2F2] border-b border-[#D5D9D9] px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs text-[#565959]">
                    <div className="flex flex-wrap gap-6">
                      <div>
                        <span className="block uppercase text-[10px] font-semibold">
                          Order Placed
                        </span>
                        <span className="text-[#0F1111] font-medium">{order.placedAt}</span>
                      </div>
                      <div>
                        <span className="block uppercase text-[10px] font-semibold">Total</span>
                        <span className="text-[#0F1111] font-bold tabular-nums">
                          {formatINR(order.total)}
                        </span>
                      </div>
                      <div>
                        <span className="block uppercase text-[10px] font-semibold">
                          Ship To
                        </span>
                        <span className="text-[#007185] font-medium">
                          {order.address.city}
                        </span>
                      </div>
                    </div>
                    <div className="tabular-nums">
                      <span className="uppercase text-[10px] font-semibold mr-1.5">
                        Order #
                      </span>
                      <span className="font-semibold text-[#0F1111]">{order.id}</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0F1111]">
                      <CheckCircle2 size={16} className="text-[#007600]" />
                      <span>{order.status}</span>
                      <span aria-hidden="true" className="text-[#D5D9D9]">
                        ·
                      </span>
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
                                Qty: {item.quantity} · {formatINR(item.unitPrice)} ·{' '}
                                {item.selectedColor}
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
          <div className="bg-white border border-[#D5D9D9] rounded-sm p-6 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#EAEDED]">
              <span className="w-11 h-11 rounded-full bg-[#131921] text-[#FF9900] flex items-center justify-center font-display font-bold text-lg shrink-0">
                {(user.name || user.email || 'P').slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-lg font-bold text-[#0F1111] truncate">
                  {user.name}
                </h1>
                <p className="text-xs text-[#565959] truncate">{user.email}</p>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <span className="block text-xs text-[#565959]">Full name</span>
                <span className="font-semibold text-[#0F1111]">{user.name}</span>
              </div>
              <div>
                <span className="block text-xs text-[#565959]">Email</span>
                <span className="font-semibold text-[#0F1111]">{user.email}</span>
              </div>
              {user.phone && (
                <div>
                  <span className="block text-xs text-[#565959]">Phone</span>
                  <span className="font-semibold text-[#0F1111] tabular-nums">
                    +91 {user.phone}
                  </span>
                </div>
              )}
              <div>
                <span className="block text-xs text-[#565959]">Account type</span>
                <span className="font-semibold text-[#0F1111] capitalize">
                  {user.role || 'customer'}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#007600] pt-1">
              Your cart, saved addresses, and orders sync automatically across devices.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EAEDED]">
              <button
                type="button"
                onClick={() => navigateToOrders()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-bold text-[#131921] cursor-pointer"
              >
                <Package size={14} /> My Orders
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={navigateToAdmin}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#131921] hover:bg-[#232F3E] text-xs font-bold text-[#FF9900] cursor-pointer"
                >
                  <ShieldCheck size={14} /> Open Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  void signOut();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#D5D9D9] hover:bg-[#F7FAFA] text-xs font-semibold text-[#0F1111] cursor-pointer"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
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
                    {addr.city}, {addr.state} –{' '}
                    <span className="tabular-nums font-semibold">{addr.pincode}</span>
                  </p>
                  <p className="text-[#565959] mt-1 tabular-nums">Phone: +91 {addr.phone}</p>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigateToOrders()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
              >
                <User size={13} /> Manage addresses during checkout
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
};
