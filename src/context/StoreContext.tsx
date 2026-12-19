import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_ADDRESSES,
  POPULAR_LOCATIONS,
  PRODUCTS,
  getProductById,
} from '../data/catalog';
import type {
  Address,
  CartItem,
  Category,
  FilterState,
  LocationInfo,
  Order,
  PageView,
  PaymentMethod,
  Product,
  ProductReview,
  SavedItem,
  UserProfile,
} from '../types';
import { buildCartKey, generateOrderId, getFullDeliveryDate } from '../utils/format';

interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface PersistedState {
  cart: CartItem[];
  savedForLater: SavedItem[];
  orders: Order[];
  addresses: Address[];
  location: LocationInfo;
  user: UserProfile;
  customReviews: Record<string, ProductReview[]>;
}

const STORAGE_KEY = 'piwave_store_v1';

const DEFAULT_FILTER: FilterState = {
  query: '',
  category: 'All',
  minPrice: 0,
  maxPrice: 100000,
  minRating: 0,
  brands: [],
  fastDeliveryOnly: false,
  sortBy: 'featured',
  dealsOnly: false,
  bestSellersOnly: false,
};

function createInitialPersistedState(): PersistedState {
  const sampleOrder: Order = {
    id: '404-8392014-6621983',
    placedAt: '11 December 2026',
    deliveryEstimate: 'Delivered 14 December 2026',
    status: 'Delivered',
    items: [
      {
        key: buildCartKey('pw-501', 'Hardcover Edition', 'Hardcover'),
        productId: 'pw-501',
        quantity: 1,
        selectedColor: 'Hardcover Edition',
        selectedSize: 'Hardcover',
        unitPrice: 549,
      },
      {
        key: buildCartKey('pw-103', 'Slate Navy'),
        productId: 'pw-103',
        quantity: 1,
        selectedColor: 'Slate Navy',
        unitPrice: 2999,
      },
    ],
    address: DEFAULT_ADDRESSES[0],
    paymentMethod: 'upi',
    paymentDetail: 'aarav.sharma@okhdfcbank',
    subtotal: 3548,
    discount: 0,
    deliveryFee: 0,
    total: 3548,
  };

  return {
    cart: [
      {
        key: buildCartKey('pw-101', 'Obsidian Bronze'),
        productId: 'pw-101',
        quantity: 1,
        selectedColor: 'Obsidian Bronze',
        unitPrice: 18990,
      },
    ],
    savedForLater: [],
    orders: [sampleOrder],
    addresses: DEFAULT_ADDRESSES,
    location: POPULAR_LOCATIONS[0],
    user: {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@example.in',
      phone: '9820145678',
      isSignedIn: true,
    },
    customReviews: {},
  };
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const fallback = createInitialPersistedState();
    return {
      cart: Array.isArray(parsed.cart) ? parsed.cart : fallback.cart,
      savedForLater: Array.isArray(parsed.savedForLater) ? parsed.savedForLater : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
      addresses:
        Array.isArray(parsed.addresses) && parsed.addresses.length > 0
          ? parsed.addresses
          : fallback.addresses,
      location: parsed.location?.city ? parsed.location : fallback.location,
      user: parsed.user?.email ? parsed.user : fallback.user,
      customReviews:
        parsed.customReviews && typeof parsed.customReviews === 'object'
          ? parsed.customReviews
          : {},
    };
  } catch {
    return createInitialPersistedState();
  }
}

interface StoreContextValue {
  view: PageView;
  navigateHome: () => void;
  navigateToListing: (overrides?: Partial<FilterState>) => void;
  navigateToProduct: (productId: string) => void;
  navigateToCart: () => void;
  navigateToCheckout: () => void;
  navigateToOrders: (highlightedOrderId?: string) => void;
  navigateToAccount: () => void;

  filters: FilterState;
  updateFilters: (patch: Partial<FilterState>) => void;
  resetFilters: () => void;
  allProducts: Product[];
  filteredProducts: Product[];

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartMrpTotal: number;
  deliveryFee: number;
  savedForLater: SavedItem[];
  addToCart: (
    productId: string,
    quantity: number,
    selectedColor?: string,
    selectedSize?: string,
    openCartAfter?: boolean
  ) => void;
  buyNow: (
    productId: string,
    quantity: number,
    selectedColor?: string,
    selectedSize?: string
  ) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  saveForLater: (key: string) => void;
  moveToCartFromSaved: (key: string) => void;
  removeFromSaved: (key: string) => void;

  orders: Order[];
  placeOrder: (
    address: Address,
    paymentMethod: PaymentMethod,
    paymentDetail: string,
    promoDiscount?: number
  ) => Order;

  addresses: Address[];
  addAddress: (address: Omit<Address, 'id'>) => Address;
  location: LocationInfo;
  setLocation: (location: LocationInfo) => void;
  user: UserProfile;
  signIn: (name: string, email: string, phone?: string) => void;
  signOut: () => void;

  addReview: (
    productId: string,
    rating: number,
    title: string,
    body: string
  ) => void;
  getProductWithReviews: (productId: string) => Product | undefined;

  toast: ToastMessage | null;
  dismissToast: () => void;
  isLocationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadState());
  const [view, setView] = useState<PageView>({ name: 'home' });
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTER);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore quota issues in private browsing
    }
  }, [persisted]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (text: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ id: Date.now(), text, actionLabel, onAction });
  };

  const navigateHome = () => {
    setView({ name: 'home' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToListing = (overrides?: Partial<FilterState>) => {
    setFilters({
      ...DEFAULT_FILTER,
      ...(overrides ?? {}),
    });
    setView({ name: 'listing' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToProduct = (productId: string) => {
    setView({ name: 'product', productId });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToCart = () => {
    setView({ name: 'cart' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToCheckout = () => {
    setView({ name: 'checkout' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToOrders = (highlightedOrderId?: string) => {
    setView({ name: 'orders', highlightedOrderId });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToAccount = () => {
    setView({ name: 'account' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const updateFilters = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetFilters = () => {
    setFilters((prev) => ({
      ...DEFAULT_FILTER,
      query: prev.query,
    }));
  };

  const allProducts = useMemo<Product[]>(() => {
    return PRODUCTS.map((p) => {
      const extras = persisted.customReviews[p.id];
      if (!extras || extras.length === 0) return p;
      const mergedReviews = [...extras, ...p.reviews];
      const baseSum = p.rating * p.reviewCount;
      const extraSum = extras.reduce((acc, r) => acc + r.rating, 0);
      const totalCount = p.reviewCount + extras.length;
      const avgRating = Number(((baseSum + extraSum) / totalCount).toFixed(1));
      return {
        ...p,
        rating: avgRating,
        reviewCount: totalCount,
        reviews: mergedReviews,
      };
    });
  }, [persisted.customReviews]);

  const getProductWithReviews = (productId: string): Product | undefined => {
    return allProducts.find((p) => p.id === productId);
  };

  const filteredProducts = useMemo<Product[]>(() => {
    const q = filters.query.trim().toLowerCase();
    const list = allProducts.filter((p) => {
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (filters.dealsOnly && !p.isTodaysDeal) return false;
      if (filters.bestSellersOnly && !p.isBestSeller) return false;
      if (p.price < filters.minPrice || p.price > filters.maxPrice) return false;
      if (p.rating < filters.minRating) return false;
      if (filters.brands.length > 0 && !filters.brands.includes(p.brand)) return false;
      if (filters.fastDeliveryOnly && !p.fastDelivery) return false;
      if (q) {
        const hay = `${p.title} ${p.shortTitle} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (filters.sortBy) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'rating-desc':
        return [...list].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      case 'featured':
      default:
        return [...list].sort(
          (a, b) =>
            Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) ||
            b.reviewCount - a.reviewCount
        );
    }
  }, [allProducts, filters]);

  const addToCart = (
    productId: string,
    quantity: number,
    selectedColor?: string,
    selectedSize?: string,
    openCartAfter = false
  ) => {
    const product = getProductById(productId);
    if (!product) return;
    const color = selectedColor ?? product.colors[0]?.name ?? 'Standard';
    const colorObj = product.colors.find((c) => c.name === color);
    const size = selectedSize ?? product.sizes?.[0];
    const unitPrice = product.price + (colorObj?.priceDelta ?? 0);
    const key = buildCartKey(productId, color, size);

    setPersisted((prev) => {
      const existing = prev.cart.find((item) => item.key === key);
      const nextCart = existing
        ? prev.cart.map((item) =>
            item.key === key
              ? { ...item, quantity: Math.min(10, item.quantity + quantity), unitPrice }
              : item
          )
        : [
            ...prev.cart,
            { key, productId, quantity: Math.min(10, quantity), selectedColor: color, selectedSize: size, unitPrice },
          ];
      return { ...prev, cart: nextCart };
    });

    if (openCartAfter) {
      navigateToCart();
    } else {
      showToast(`Added "${product.shortTitle}" to cart`, 'View Cart', navigateToCart);
    }
  };

  const buyNow = (
    productId: string,
    quantity: number,
    selectedColor?: string,
    selectedSize?: string
  ) => {
    const product = getProductById(productId);
    if (!product) return;
    const color = selectedColor ?? product.colors[0]?.name ?? 'Standard';
    const colorObj = product.colors.find((c) => c.name === color);
    const size = selectedSize ?? product.sizes?.[0];
    const unitPrice = product.price + (colorObj?.priceDelta ?? 0);
    const key = buildCartKey(productId, color, size);

    setPersisted((prev) => {
      const existing = prev.cart.find((item) => item.key === key);
      const nextCart = existing
        ? prev.cart.map((item) =>
            item.key === key
              ? { ...item, quantity: Math.min(10, Math.max(item.quantity, quantity)), unitPrice }
              : item
          )
        : [
            ...prev.cart,
            { key, productId, quantity: Math.min(10, quantity), selectedColor: color, selectedSize: size, unitPrice },
          ];
      return { ...prev, cart: nextCart };
    });
    navigateToCheckout();
  };

  const updateCartQty = (key: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(key);
      return;
    }
    setPersisted((prev) => ({
      ...prev,
      cart: prev.cart.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(10, quantity) } : item
      ),
    }));
  };

  const removeFromCart = (key: string) => {
    setPersisted((prev) => ({
      ...prev,
      cart: prev.cart.filter((item) => item.key !== key),
    }));
    showToast('Removed item from your cart');
  };

  const saveForLater = (key: string) => {
    setPersisted((prev) => {
      const item = prev.cart.find((c) => c.key === key);
      if (!item) return prev;
      const alreadySaved = prev.savedForLater.some((s) => s.key === key);
      return {
        ...prev,
        cart: prev.cart.filter((c) => c.key !== key),
        savedForLater: alreadySaved
          ? prev.savedForLater
          : [
              ...prev.savedForLater,
              {
                key: item.key,
                productId: item.productId,
                selectedColor: item.selectedColor,
                selectedSize: item.selectedSize,
                unitPrice: item.unitPrice,
              },
            ],
      };
    });
    showToast('Saved item for later');
  };

  const moveToCartFromSaved = (key: string) => {
    setPersisted((prev) => {
      const saved = prev.savedForLater.find((s) => s.key === key);
      if (!saved) return prev;
      const existing = prev.cart.find((c) => c.key === key);
      return {
        ...prev,
        savedForLater: prev.savedForLater.filter((s) => s.key !== key),
        cart: existing
          ? prev.cart.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c))
          : [...prev.cart, { ...saved, quantity: 1 }],
      };
    });
    showToast('Moved item back to cart');
  };

  const removeFromSaved = (key: string) => {
    setPersisted((prev) => ({
      ...prev,
      savedForLater: prev.savedForLater.filter((s) => s.key !== key),
    }));
  };

  const cartCount = useMemo(
    () => persisted.cart.reduce((sum, item) => sum + item.quantity, 0),
    [persisted.cart]
  );

  const cartSubtotal = useMemo(
    () => persisted.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [persisted.cart]
  );

  const cartMrpTotal = useMemo(
    () =>
      persisted.cart.reduce((sum, item) => {
        const product = getProductById(item.productId);
        return sum + (product?.mrp ?? item.unitPrice) * item.quantity;
      }, 0),
    [persisted.cart]
  );

  const deliveryFee = cartSubtotal === 0 || cartSubtotal >= 499 ? 0 : 49;

  const addAddress = (address: Omit<Address, 'id'>): Address => {
    const created: Address = { ...address, id: `addr-${Date.now()}` };
    setPersisted((prev) => ({
      ...prev,
      addresses: [created, ...prev.addresses],
    }));
    showToast(`Saved delivery address for ${created.city}`);
    return created;
  };

  const placeOrder = (
    address: Address,
    paymentMethod: PaymentMethod,
    paymentDetail: string,
    promoDiscount = 0
  ): Order => {
    const subtotal = cartSubtotal;
    const fee = subtotal >= 499 ? 0 : 49;
    const discount = Math.min(subtotal, promoDiscount);
    const total = Math.max(0, subtotal - discount + fee);
    const order: Order = {
      id: generateOrderId(),
      placedAt: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      deliveryEstimate: `Arriving ${getFullDeliveryDate(2)}`,
      status: 'Confirmed',
      items: [...persisted.cart],
      address,
      paymentMethod,
      paymentDetail,
      subtotal,
      discount,
      deliveryFee: fee,
      total,
    };
    setPersisted((prev) => ({
      ...prev,
      cart: [],
      orders: [order, ...prev.orders],
    }));
    return order;
  };

  const setLocation = (location: LocationInfo) => {
    setPersisted((prev) => ({ ...prev, location }));
    showToast(`Delivery location updated to ${location.city} (${location.pincode})`);
  };

  const signIn = (name: string, email: string, phone?: string) => {
    setPersisted((prev) => ({
      ...prev,
      user: {
        name: name.trim() || 'Pi Wave Member',
        email: email.trim(),
        phone: phone?.trim() || prev.user.phone,
        isSignedIn: true,
      },
    }));
    showToast(`Welcome back, ${name.trim() || 'Member'}`);
  };

  const signOut = () => {
    setPersisted((prev) => ({
      ...prev,
      user: { ...prev.user, isSignedIn: false },
    }));
    showToast('Signed out of Pi Wave');
  };

  const addReview = (productId: string, rating: number, title: string, body: string) => {
    const review: ProductReview = {
      id: `rev-${Date.now()}`,
      author: persisted.user.isSignedIn ? persisted.user.name : 'Verified Customer',
      rating,
      title: title.trim(),
      body: body.trim(),
      date: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      city: persisted.location.city,
      verified: true,
      helpfulCount: 0,
    };
    setPersisted((prev) => ({
      ...prev,
      customReviews: {
        ...prev.customReviews,
        [productId]: [review, ...(prev.customReviews[productId] ?? [])],
      },
    }));
    showToast('Thank you! Your customer review has been published.');
  };

  return (
    <StoreContext.Provider
      value={{
        view,
        navigateHome,
        navigateToListing,
        navigateToProduct,
        navigateToCart,
        navigateToCheckout,
        navigateToOrders,
        navigateToAccount,
        filters,
        updateFilters,
        resetFilters,
        allProducts,
        filteredProducts,
        cart: persisted.cart,
        cartCount,
        cartSubtotal,
        cartMrpTotal,
        deliveryFee,
        savedForLater: persisted.savedForLater,
        addToCart,
        buyNow,
        updateCartQty,
        removeFromCart,
        saveForLater,
        moveToCartFromSaved,
        removeFromSaved,
        orders: persisted.orders,
        placeOrder,
        addresses: persisted.addresses,
        addAddress,
        location: persisted.location,
        setLocation,
        user: persisted.user,
        signIn,
        signOut,
        addReview,
        getProductWithReviews,
        toast,
        dismissToast: () => setToast(null),
        isLocationModalOpen,
        setLocationModalOpen,
        isMobileMenuOpen,
        setMobileMenuOpen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}

export type { Category };
