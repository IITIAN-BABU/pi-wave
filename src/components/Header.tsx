import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Address, Category } from '../types';
import { formatFullAddressLine, getFirstName } from '../data/indianStates';
import { AddressForm } from './AddressForm';
import { PiWaveLogo } from './PiWaveLogo';
import { UserAvatar } from './UserAvatar';

export const Header: React.FC = () => {
  const {
    navigateHome,
    navigateToListing,
    navigateToCart,
    navigateToOrders,
    navigateToAccount,
    navigateToAdmin,
    isAdmin,
    categoryNames,
    storeCategories,
    storeSettings,
    filters,
    cartCount,
    addresses,
    defaultAddress,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    location,
    user,
    signOut,
    isLocationModalOpen,
    setLocationModalOpen,
    isMobileMenuOpen,
    setMobileMenuOpen,
  } = useStore();

  const [searchText, setSearchText] = useState(filters.query);
  const [searchCategory, setSearchCategory] = useState<Category>(filters.category);
  const [isAccountOpen, setAccountOpen] = useState(false);
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState('');
  const [modalMode, setModalMode] = useState<'list' | 'add' | 'edit'>('list');
  const [editingAddr, setEditingAddr] = useState<Address | undefined>(undefined);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchText(filters.query);
    setSearchCategory(filters.category);
  }, [filters.query, filters.category]);

  useEffect(() => {
    if (!isLocationModalOpen) {
      setModalMode('list');
      setEditingAddr(undefined);
    }
  }, [isLocationModalOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateToListing({
      query: searchText,
      category: searchCategory,
      dealsOnly: false,
      bestSellersOnly: false,
    });
  };

  const handleSaveModalAddress = (data: Omit<Address, 'id'>) => {
    if (modalMode === 'edit' && editingAddr) {
      updateAddress(editingAddr.id, data);
    } else {
      addAddress(data);
    }
    setModalMode('list');
    setEditingAddr(undefined);
    if (data.isDefault || addresses.length === 0) {
      setLocationModalOpen(false);
    }
  };

  const headerDeliverLine1 = defaultAddress
    ? `Deliver to ${getFirstName(defaultAddress.fullName) || 'Customer'}`
    : location.city && location.pincode
    ? 'Deliver to'
    : 'Select your address';
  const headerDeliverLine2 = defaultAddress
    ? `${defaultAddress.city} - ${defaultAddress.pincode}`
    : location.city && location.pincode
    ? `${location.city} - ${location.pincode}`
    : 'Add Delivery Address';
  const mobileDeliverLabel = defaultAddress
    ? `${defaultAddress.city} - ${defaultAddress.pincode}`
    : location.city && location.pincode
    ? `${location.city} - ${location.pincode}`
    : 'Add address';

  const activeCategories = storeCategories.filter((c) => c.active);
  const subNavItems: { label: string; action: () => void }[] = [
    { label: 'Best Sellers', action: () => navigateToListing({ bestSellersOnly: true }) },
    { label: "Today's Deals", action: () => navigateToListing({ dealsOnly: true }) },
    ...activeCategories.map((cat) => ({
      label: cat.name,
      action: () => navigateToListing({ category: cat.name }),
    })),
    { label: 'Customer Service', action: () => navigateToAccount() },
  ];

  const announcementText = storeSettings.announcementBar?.trim() || '';
  const showAnnouncement = Boolean(
    announcementText && dismissedAnnouncement !== announcementText
  );

  return (
    <>
      <header className="w-full sticky top-0 z-40 shadow-sm">
        {/* Live Store Announcement Bar */}
        {showAnnouncement && (
          <div className="bg-[#232F3E] text-white border-b border-white/10">
            <div className="max-w-[1440px] mx-auto px-3 sm:px-4 py-1.5 flex items-center justify-center gap-3 text-[11px] sm:text-xs font-medium">
              <span className="truncate text-center text-[#FDE68A]">{announcementText}</span>
              <button
                type="button"
                onClick={() => setDismissedAnnouncement(announcementText)}
                aria-label="Dismiss announcement"
                className="text-white/70 hover:text-white shrink-0 cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Primary Deep Navy Header */}
        <div className="bg-[#131921] text-white">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-4 h-16 flex items-center gap-2 sm:gap-4">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open categories menu"
              className="lg:hidden p-2 rounded-sm hover:outline hover:outline-1 hover:outline-white shrink-0"
            >
              <Menu size={22} />
            </button>

            {/* Logo */}
            <button
              type="button"
              onClick={navigateHome}
              className="px-2 py-1 rounded-sm hover:outline hover:outline-1 hover:outline-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9900] shrink-0"
              aria-label={`${storeSettings.brandName} Home`}
            >
              <PiWaveLogo variant="light" size="md" brandName={storeSettings.brandName} />
            </button>

            {/* Deliver to Location Selector */}
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="hidden md:flex items-end gap-1.5 px-2.5 py-1.5 rounded-sm hover:outline hover:outline-1 hover:outline-white shrink-0 text-left max-w-[210px] cursor-pointer"
            >
              <MapPin size={17} className="text-white mb-0.5 shrink-0" />
              <span className="leading-tight whitespace-nowrap min-w-0">
                <span className="block text-[11px] text-[#CCCCCC] truncate">
                  {headerDeliverLine1}
                </span>
                <span className="block text-[13px] font-bold text-white truncate tabular-nums">
                  {headerDeliverLine2}
                </span>
              </span>
            </button>

            {/* Central Search Bar (Desktop & Tablet) */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden sm:flex flex-1 min-w-0 h-10 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-[#FF9900] bg-white"
            >
              <label htmlFor="pw-search-cat" className="sr-only">
                Search category
              </label>
              <select
                id="pw-search-cat"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value as Category)}
                className="bg-[#E6E6E6] hover:bg-[#DADADA] text-[#333333] text-xs font-medium px-2.5 border-r border-[#CDCDCD] focus:outline-none cursor-pointer shrink-0 max-w-[130px]"
              >
                {categoryNames.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={`Search ${storeSettings.brandName} India — phones, headphones, linen shirts, books...`}
                className="flex-1 min-w-0 px-3 text-sm text-[#0F1111] placeholder-[#6B7280] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={`Search ${storeSettings.brandName}`}
                className="bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] px-4 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Search size={20} strokeWidth={2.3} />
              </button>
            </form>

            {/* Right Controls */}
            <div className="flex items-center gap-1 sm:gap-2 ml-auto shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={navigateToAdmin}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <ShieldCheck size={14} />
                  <span className="hidden sm:inline">Admin Panel</span>
                  <span className="sm:hidden">Admin</span>
                </button>
              )}
              {/* Account & Lists Dropdown */}
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="px-2.5 py-1.5 rounded-sm hover:outline hover:outline-1 hover:outline-white text-left flex items-end gap-1 whitespace-nowrap"
                >
                  <span className="leading-tight">
                    <span className="block text-[11px] text-[#CCCCCC]">
                      Hello,{' '}
                      {user.isSignedIn
                        ? user.name.trim().split(' ')[0] || 'Account'
                        : 'Sign in'}
                    </span>
                    <span className="hidden sm:flex items-center gap-0.5 text-[13px] font-bold text-white">
                      {user.isSignedIn ? 'Account' : 'Account & Lists'} <ChevronDown size={13} />
                    </span>
                    <span className="sm:hidden text-[12px] font-bold text-white">Account</span>
                  </span>
                </button>

                {isAccountOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-60 bg-white text-[#0F1111] rounded-lg shadow-xl border border-[#E5E7EB] p-3 z-50 animate-pw-fade-in">
                    {user.isSignedIn ? (
                      <>
                        <div className="flex items-center gap-2.5 px-1.5 pb-3 border-b border-[#F3F4F6]">
                          <UserAvatar
                            name={user.name}
                            email={user.email}
                            photoURL={user.photoURL}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#111827] truncate">
                              {user.name}
                            </p>
                            <p className="text-xs text-[#6B7280] truncate">{user.email}</p>
                          </div>
                        </div>

                        <div className="py-1.5 space-y-0.5 text-[13px]">
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigateToAccount(undefined, 'overview');
                            }}
                            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-[#F3F4F6] text-[#1F2937] font-medium text-left transition-colors cursor-pointer"
                          >
                            <User size={15} className="text-[#6B7280]" /> My Account
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigateToAccount(undefined, 'orders');
                            }}
                            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-[#F3F4F6] text-[#1F2937] font-medium text-left transition-colors cursor-pointer"
                          >
                            <Package size={15} className="text-[#6B7280]" /> My Orders
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigateToAccount(undefined, 'addresses');
                            }}
                            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-[#F3F4F6] text-[#1F2937] font-medium text-left transition-colors cursor-pointer"
                          >
                            <MapPin size={15} className="text-[#6B7280]" /> Saved Addresses
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setAccountOpen(false);
                                navigateToAdmin();
                              }}
                              className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md bg-[#FFF8EB] hover:bg-[#FFEFD0] text-[#131921] font-semibold text-left transition-colors cursor-pointer"
                            >
                              <ShieldCheck size={15} className="text-[#D97706]" /> Admin Panel
                            </button>
                          )}
                        </div>

                        <div className="pt-1.5 border-t border-[#F3F4F6]">
                          <button
                            type="button"
                            onClick={() => {
                              void signOut();
                              setAccountOpen(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-[#FEF2F2] text-[#DC2626] text-[13px] font-medium text-left transition-colors cursor-pointer"
                          >
                            <LogOut size={15} /> Sign Out
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="p-1 space-y-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            navigateToAccount('signin');
                          }}
                          className="w-full py-2 px-4 rounded-md bg-[#131921] hover:bg-[#232F3E] text-sm font-semibold text-white transition-colors cursor-pointer"
                        >
                          Sign in
                        </button>
                        <p className="text-xs text-[#6B7280]">
                          New to Pi Wave?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigateToAccount('signup');
                            }}
                            className="text-[#131921] hover:text-[#FF9900] font-semibold hover:underline cursor-pointer"
                          >
                            Create account
                          </button>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Returns & Orders */}
              <button
                type="button"
                onClick={() => navigateToOrders()}
                className="hidden lg:flex flex-col leading-tight px-2.5 py-1.5 rounded-sm hover:outline hover:outline-1 hover:outline-white whitespace-nowrap text-left cursor-pointer"
              >
                <span className="text-[11px] text-[#CCCCCC]">Returns</span>
                <span className="text-[13px] font-bold text-white">& Orders</span>
              </button>

              {/* Shopping Cart */}
              <button
                type="button"
                onClick={navigateToCart}
                aria-label={`Shopping cart with ${cartCount} items`}
                className="flex items-end gap-1.5 px-2.5 py-1.5 rounded-sm hover:outline hover:outline-1 hover:outline-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="relative inline-flex items-center">
                  <ShoppingCart size={26} strokeWidth={1.8} />
                  <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-[#FF9900] text-[#131921] text-xs font-extrabold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                </span>
                <span className="hidden sm:inline text-[13px] font-bold text-white mb-0.5">
                  Cart
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className="sm:hidden px-3 pb-2.5">
            <form
              onSubmit={handleSearchSubmit}
              className="flex h-10 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#FF9900]"
            >
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search Pi Wave India..."
                className="flex-1 min-w-0 px-3 text-sm text-[#0F1111] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] px-3.5 flex items-center justify-center shrink-0"
              >
                <Search size={19} strokeWidth={2.3} />
              </button>
            </form>
          </div>
        </div>

        {/* Secondary Slate Blue Navigation Bar */}
        <nav
          aria-label="Categories"
          className="bg-[#232F3E] text-white border-t border-white/10"
        >
          <div className="max-w-[1440px] mx-auto px-3 sm:px-4 h-10 flex items-center gap-1 overflow-x-auto no-scrollbar text-[13px]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 font-bold rounded-sm hover:outline hover:outline-1 hover:outline-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Menu size={16} /> All
            </button>
            {subNavItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="px-2.5 py-1.5 rounded-sm hover:outline hover:outline-1 hover:outline-white whitespace-nowrap shrink-0 font-medium text-white/95 hover:text-white transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="md:hidden ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#E5E7EB] whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
            >
              <MapPin size={13} /> {mobileDeliverLabel}
            </button>
          </div>
        </nav>
      </header>

      {/* Collapsible Side Menu Drawer ("All") */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto shadow-2xl flex flex-col animate-pw-fade-in">
            <div className="bg-[#232F3E] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.isSignedIn ? (
                  <UserAvatar
                    name={user.name}
                    email={user.email}
                    photoURL={user.photoURL}
                    size="sm"
                  />
                ) : (
                  <User size={20} />
                )}
                <span className="font-display font-bold text-base truncate">
                  Hello,{' '}
                  {user.isSignedIn
                    ? user.name.trim().split(' ')[0] || 'Account'
                    : 'Sign in'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-5 text-sm">
              <div>
                <h3 className="font-display font-bold text-[#0F1111] mb-2">Shop by Category</h3>
                <ul className="space-y-1">
                  {categoryNames.map((cat) => (
                    <li key={cat}>
                      <button
                        type="button"
                        onClick={() => navigateToListing({ category: cat })}
                        className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] font-medium cursor-pointer"
                      >
                        {cat === 'All' ? 'All Products' : cat}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-[#EAEDED] pt-4">
                <h3 className="font-display font-bold text-[#0F1111] mb-2">Trending</h3>
                <ul className="space-y-1">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToListing({ dealsOnly: true })}
                      className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                    >
                      Today's Deals
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToListing({ bestSellersOnly: true })}
                      className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                    >
                      Best Sellers
                    </button>
                  </li>
                </ul>
              </div>
              <div className="border-t border-[#EAEDED] pt-4">
                <h3 className="font-display font-bold text-[#0F1111] mb-2">Your Account</h3>
                <ul className="space-y-1">
                  {user.isSignedIn ? (
                    <>
                      <li>
                        <button
                          type="button"
                          onClick={() => navigateToAccount(undefined, 'overview')}
                          className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                        >
                          My Account
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => navigateToAccount(undefined, 'orders')}
                          className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                        >
                          My Orders
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => navigateToAccount(undefined, 'addresses')}
                          className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                        >
                          Saved Addresses
                        </button>
                      </li>
                    </>
                  ) : (
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateToAccount('signin')}
                        className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] font-semibold cursor-pointer"
                      >
                        Sign in / Create account
                      </button>
                    </li>
                  )}
                  <li>
                    <button
                      type="button"
                      onClick={navigateToCart}
                      className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                    >
                      Shopping Cart ({cartCount})
                    </button>
                  </li>
                  {isAdmin && (
                    <li>
                      <button
                        type="button"
                        onClick={navigateToAdmin}
                        className="w-full flex items-center gap-2 text-left py-2 px-2 rounded bg-[#FFF8EB] hover:bg-[#FFEFD0] text-[#131921] font-bold cursor-pointer mt-1"
                      >
                        <ShieldCheck size={15} className="text-[#D97706]" /> Admin Panel
                      </button>
                    </li>
                  )}
                  {user.isSignedIn && (
                    <li className="pt-1 border-t border-[#EAEDED] mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          void signOut();
                          setMobileMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 text-left py-2 px-2 rounded hover:bg-[#FEF2F2] text-[#DC2626] font-medium cursor-pointer"
                      >
                        <LogOut size={15} /> Sign Out
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Deliver To Location / Address Manager Modal */}
      {isLocationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setLocationModalOpen(false)}
            aria-hidden="true"
          />
          <div
            className={`relative z-10 w-full ${
              modalMode === 'list' ? 'max-w-lg' : 'max-w-xl'
            } max-h-[90vh] flex flex-col bg-white rounded-lg shadow-2xl overflow-hidden animate-pw-fade-in`}
          >
            <div className="bg-[#F0F2F2] border-b border-[#D5D9D9] px-5 py-3.5 flex items-center justify-between shrink-0">
              <h2 className="font-display font-bold text-base text-[#0F1111]">
                {modalMode === 'add'
                  ? 'Add New Address'
                  : modalMode === 'edit'
                  ? 'Edit Address'
                  : 'Choose your delivery address'}
              </h2>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close address modal"
                className="p-1 text-[#565959] hover:text-[#0F1111] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {modalMode === 'list' ? (
                <>
                  {addresses.length === 0 ? (
                    <div className="py-8 px-4 text-center border border-dashed border-[#D5D9D9] rounded-md bg-[#FAFAFA] space-y-3">
                      <MapPin size={32} className="mx-auto text-[#9CA3AF]" strokeWidth={1.6} />
                      <div>
                        <p className="font-display font-bold text-sm text-[#0F1111]">
                          No address saved yet
                        </p>
                        <p className="text-xs text-[#565959] mt-1">
                          Add an Indian delivery address to see accurate delivery estimates and checkout faster.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddr(undefined);
                          setModalMode('add');
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-xs font-bold text-[#131921] cursor-pointer"
                      >
                        <Plus size={14} /> Add New Address
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-[#565959]">
                        Select a saved address to set it as your default delivery location.
                      </p>
                      <div className="space-y-2.5">
                        {addresses.map((addr) => {
                          const active = defaultAddress?.id === addr.id;
                          return (
                            <div
                              key={addr.id}
                              className={`p-3.5 rounded-md border text-xs transition-colors ${
                                active
                                  ? 'border-[#FF9900] bg-[#FFF8EB]'
                                  : 'border-[#D5D9D9] hover:border-[#888C8C]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setDefaultAddress(addr.id);
                                  setLocationModalOpen(false);
                                }}
                                className="w-full text-left space-y-0.5 cursor-pointer"
                              >
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span className="font-bold text-sm text-[#0F1111]">
                                    {addr.fullName}
                                  </span>
                                  {addr.addressType && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-[#EAEDED] text-[#333333]">
                                      {addr.addressType}
                                    </span>
                                  )}
                                  {active && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#131921] text-[#FF9900]">
                                      Default
                                    </span>
                                  )}
                                </div>
                                <p className="text-[#333333] leading-relaxed">
                                  {formatFullAddressLine(addr)}
                                </p>
                                <p className="text-[#333333] tabular-nums">
                                  {addr.city}, {addr.state} –{' '}
                                  <span className="font-semibold">{addr.pincode}</span>
                                </p>
                                <p className="text-[#565959] tabular-nums">
                                  Mobile: +91 {addr.phone}
                                </p>
                              </button>
                              <div className="flex items-center gap-3 mt-2.5 pt-2 border-t border-[#EAEDED]">
                                {!active && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDefaultAddress(addr.id);
                                      setLocationModalOpen(false);
                                    }}
                                    className="text-[11px] font-semibold text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                                  >
                                    Set as Default
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAddr(addr);
                                    setModalMode('edit');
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
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddr(undefined);
                          setModalMode('add');
                        }}
                        className="w-full py-2.5 px-4 rounded-md border border-dashed border-[#888C8C] hover:border-[#131921] hover:bg-[#F7FAFA] text-xs font-bold text-[#131921] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus size={14} /> Add New Address
                      </button>
                    </>
                  )}
                </>
              ) : (
                <AddressForm
                  initialAddress={modalMode === 'edit' ? editingAddr : undefined}
                  defaultFullName={user.isSignedIn ? user.name : ''}
                  defaultPhone={user.isSignedIn ? user.phone : ''}
                  forceDefaultCheckbox={addresses.length === 0}
                  compact
                  onCancel={() => {
                    setModalMode('list');
                    setEditingAddr(undefined);
                  }}
                  onSave={handleSaveModalAddress}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
