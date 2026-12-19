import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  MapPin,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { POPULAR_LOCATIONS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import type { Category } from '../types';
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
    location,
    setLocation,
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
  const [customCity, setCustomCity] = useState('');
  const [customPincode, setCustomPincode] = useState('');
  const [pincodeError, setPincodeError] = useState('');
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchText(filters.query);
    setSearchCategory(filters.category);
  }, [filters.query, filters.category]);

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

  const handleApplyPincode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(customPincode.trim())) {
      setPincodeError('Enter a valid 6-digit Indian pincode.');
      return;
    }
    setLocation({
      city: customCity.trim() || 'India',
      pincode: customPincode.trim(),
    });
    setCustomCity('');
    setCustomPincode('');
    setPincodeError('');
    setLocationModalOpen(false);
  };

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
              className="hidden md:flex items-end gap-1.5 px-2.5 py-1.5 rounded-sm hover:outline hover:outline-1 hover:outline-white shrink-0 text-left"
            >
              <MapPin size={17} className="text-white mb-0.5 shrink-0" />
              <span className="leading-tight whitespace-nowrap">
                <span className="block text-[11px] text-[#CCCCCC]">Deliver to</span>
                <span className="block text-[13px] font-bold text-white">
                  {location.city} {location.pincode}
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
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <ShieldCheck size={14} /> Admin Panel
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
                      Account & Lists <ChevronDown size={13} />
                    </span>
                    <span className="sm:hidden text-[12px] font-bold text-white">Account</span>
                  </span>
                </button>

                {isAccountOpen && (
                  <div className="absolute right-0 top-full mt-1 w-64 bg-white text-[#0F1111] rounded-md shadow-xl border border-[#D5D9D9] p-4 z-50 animate-pw-fade-in">
                    <div className="pb-3 border-b border-[#EAEDED]">
                      {user.isSignedIn ? (
                        <div className="flex items-center gap-2.5">
                          <UserAvatar
                            name={user.name}
                            email={user.email}
                            photoURL={user.photoURL}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">{user.name}</p>
                            <p className="text-xs text-[#565959] truncate">{user.email}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigateToAccount('signin');
                            }}
                            className="w-full py-2 px-4 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-sm font-bold text-[#131921] transition-colors cursor-pointer"
                          >
                            Sign in
                          </button>
                          <p className="text-[11px] text-[#565959]">
                            New customer?{' '}
                            <button
                              type="button"
                              onClick={() => {
                                setAccountOpen(false);
                                navigateToAccount('signup');
                              }}
                              className="text-[#007185] hover:text-[#C7511F] font-semibold hover:underline cursor-pointer"
                            >
                              Start here.
                            </button>
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="pt-2.5 space-y-1 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          navigateToOrders();
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F3F4F6] text-left cursor-pointer"
                      >
                        <Package size={15} className="text-[#565959]" /> My Orders
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          navigateToAccount('signin');
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#F3F4F6] text-left cursor-pointer"
                      >
                        <User size={15} className="text-[#565959]" /> Saved Addresses
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            navigateToAdmin();
                          }}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded bg-[#FFF8EB] hover:bg-[#FFEFD0] text-[#131921] font-semibold text-left cursor-pointer"
                        >
                          <ShieldCheck size={15} className="text-[#D97706]" /> Admin Panel
                        </button>
                      )}
                      {user.isSignedIn && (
                        <button
                          type="button"
                          onClick={() => {
                            void signOut();
                            setAccountOpen(false);
                          }}
                          className="w-full text-left px-2 py-1.5 mt-1 border-t border-[#EAEDED] pt-2.5 text-[#007185] hover:text-[#C7511F] text-xs font-semibold cursor-pointer"
                        >
                          Sign Out
                        </button>
                      )}
                    </div>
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
              className="md:hidden ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#E5E7EB] whitespace-nowrap shrink-0"
            >
              <MapPin size={13} /> {location.city}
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
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToAccount()}
                      className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                    >
                      Profile & Saved Addresses
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToOrders()}
                      className="w-full text-left py-2 px-2 rounded hover:bg-[#EAEDED] text-[#333333] cursor-pointer"
                    >
                      Returns & Orders
                    </button>
                  </li>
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
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Deliver To Location Modal */}
      {isLocationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setLocationModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-lg shadow-2xl overflow-hidden animate-pw-fade-in">
            <div className="bg-[#F0F2F2] border-b border-[#D5D9D9] px-5 py-3.5 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#0F1111]">
                Choose your location
              </h2>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close location modal"
                className="p-1 text-[#565959] hover:text-[#0F1111] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-[#565959]">
                Select a delivery city in India to see accurate shipping speeds and availability.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {POPULAR_LOCATIONS.map((loc) => {
                  const active = loc.pincode === location.pincode;
                  return (
                    <button
                      key={loc.pincode}
                      type="button"
                      onClick={() => {
                        setLocation(loc);
                        setLocationModalOpen(false);
                      }}
                      className={`px-3 py-2 text-left rounded-md border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#FF9900] bg-[#FFF8EB] text-[#0F1111] font-semibold'
                          : 'border-[#D5D9D9] hover:bg-[#F7FAFA] text-[#0F1111]'
                      }`}
                    >
                      <span className="block font-semibold">{loc.city}</span>
                      <span className="text-[#565959] tabular-nums">{loc.pincode}</span>
                    </button>
                  );
                })}
              </div>
              <form onSubmit={handleApplyPincode} className="pt-3 border-t border-[#EAEDED] space-y-2.5">
                <p className="text-xs font-semibold text-[#0F1111]">Or enter an Indian pincode</p>
                <div className="grid grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="City"
                    className="col-span-2 px-3 py-2 text-xs border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={customPincode}
                    onChange={(e) => {
                      setCustomPincode(e.target.value.replace(/\D/g, ''));
                      setPincodeError('');
                    }}
                    placeholder="6-digit pincode"
                    className="col-span-2 px-3 py-2 text-xs border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] tabular-nums"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 text-xs font-semibold bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] rounded-md cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {pincodeError && <p className="text-xs text-[#CC0C39]">{pincodeError}</p>}
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
