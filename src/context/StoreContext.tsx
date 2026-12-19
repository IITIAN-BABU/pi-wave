import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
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

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createInitialPersistedState(): PersistedState {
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
    orders: [],
    addresses: DEFAULT_ADDRESSES,
    location: POPULAR_LOCATIONS[0],
    user: {
      name: '',
      email: '',
      phone: '',
      isSignedIn: false,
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
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      addresses:
        Array.isArray(parsed.addresses) && parsed.addresses.length > 0
          ? parsed.addresses
          : fallback.addresses,
      location: parsed.location?.city ? parsed.location : fallback.location,
      // Restore cached auth identity to avoid header flicker until onAuthStateChanged reconciles
      user:
        parsed.user && parsed.user.isSignedIn && parsed.user.email
          ? parsed.user
          : fallback.user,
      customReviews:
        parsed.customReviews && typeof parsed.customReviews === 'object'
          ? parsed.customReviews
          : {},
    };
  } catch {
    return createInitialPersistedState();
  }
}

function mergeCartItems(cloudCart: CartItem[], guestCart: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of cloudCart) {
    if (item?.key && item.productId) {
      map.set(item.key, { ...item });
    }
  }
  for (const item of guestCart) {
    if (!item?.key || !item.productId) continue;
    const existing = map.get(item.key);
    if (existing) {
      map.set(item.key, {
        ...existing,
        quantity: Math.min(10, Math.max(existing.quantity, item.quantity)),
      });
    } else {
      map.set(item.key, { ...item });
    }
  }
  return Array.from(map.values());
}

function mergeSavedItems(cloudSaved: SavedItem[], guestSaved: SavedItem[]): SavedItem[] {
  const map = new Map<string, SavedItem>();
  for (const item of cloudSaved) {
    if (item?.key) map.set(item.key, item);
  }
  for (const item of guestSaved) {
    if (item?.key && !map.has(item.key)) map.set(item.key, item);
  }
  return Array.from(map.values());
}

function mergeAddresses(cloudAddresses: Address[], guestAddresses: Address[]): Address[] {
  if (cloudAddresses.length === 0) {
    return guestAddresses.length > 0 ? guestAddresses : DEFAULT_ADDRESSES;
  }
  const seen = new Set(cloudAddresses.map((a) => `${a.line1.trim().toLowerCase()}::${a.pincode}`));
  const merged = [...cloudAddresses];
  for (const addr of guestAddresses) {
    // Skip built-in sample defaults when user already has saved cloud addresses
    if (addr.id === 'addr-1' || addr.id === 'addr-2') continue;
    const sig = `${addr.line1.trim().toLowerCase()}::${addr.pincode}`;
    if (!seen.has(sig)) {
      seen.add(sig);
      merged.push(addr);
    }
  }
  return merged;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console.';
    default:
      if (error instanceof Error && error.message) {
        return error.message.replace(/^Firebase:\s*/i, '');
      }
      return 'Authentication failed. Please try again.';
  }
}

interface FirestoreOrderDoc extends Order {
  createdAt?: number;
}

interface StoreContextValue {
  view: PageView;
  navigateHome: () => void;
  navigateToListing: (overrides?: Partial<FilterState>) => void;
  navigateToProduct: (productId: string) => void;
  navigateToCart: () => void;
  navigateToCheckout: () => void;
  navigateToOrders: (highlightedOrderId?: string) => void;
  navigateToAccount: (initialTab?: 'signin' | 'signup') => void;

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
  authReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
    phone?: string
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;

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
  const [authReady, setAuthReady] = useState(false);

  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;

  // Holds the UID only after initial Firestore hydration completes so we never overwrite cloud data prematurely
  const hydratedUidRef = useRef<string | null>(null);
  const pendingSignupProfileRef = useRef<{ name: string; phone: string } | null>(null);
  const syncTimerRef = useRef<number | null>(null);

  // Persist guest & cached state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore quota issues in private browsing
    }
  }, [persisted]);

  // Dismiss toast automatically
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (text: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ id: Date.now(), text, actionLabel, onAction });
  };

  // Subscribe to Firebase Auth and hydrate/merge Firestore state on login
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        hydratedUidRef.current = null;
        setPersisted((prev) => ({
          ...prev,
          user: { name: '', email: '', phone: '', isSignedIn: false },
        }));
        setAuthReady(true);
        return;
      }

      const uid = fbUser.uid;
      const pendingProfile = pendingSignupProfileRef.current;
      const fallbackName =
        pendingProfile?.name ||
        fbUser.displayName ||
        (fbUser.email ? fbUser.email.split('@')[0] : 'Pi Wave Member');

      // Immediately reflect authenticated identity in UI
      setPersisted((prev) => ({
        ...prev,
        user: {
          uid,
          name: fallbackName,
          email: fbUser.email || prev.user.email,
          phone: pendingProfile?.phone || prev.user.phone || '',
          isSignedIn: true,
        },
      }));

      try {
        const userDocRef = doc(db, 'users', uid);
        const ordersColRef = collection(db, 'users', uid, 'orders');

        const [userSnap, ordersSnap] = await Promise.all([
          getDoc(userDocRef),
          getDocs(query(ordersColRef, limit(50))),
        ]);

        const cloudData = userSnap.exists()
          ? (userSnap.data() as {
              uid?: string;
              name?: string;
              email?: string;
              phone?: string;
              role?: 'customer' | 'admin';
              createdAt?: number;
              cart?: CartItem[];
              savedForLater?: SavedItem[];
              addresses?: Address[];
              location?: LocationInfo;
            })
          : {};

        const guestSnapshot = persistedRef.current;

        const mergedCart = mergeCartItems(
          Array.isArray(cloudData.cart) ? cloudData.cart : [],
          guestSnapshot.cart
        );
        const mergedSaved = mergeSavedItems(
          Array.isArray(cloudData.savedForLater) ? cloudData.savedForLater : [],
          guestSnapshot.savedForLater
        );
        const mergedAddresses = mergeAddresses(
          Array.isArray(cloudData.addresses) ? cloudData.addresses : [],
          guestSnapshot.addresses
        );

        const cloudOrders: FirestoreOrderDoc[] = ordersSnap.docs.map((d) => ({
          ...(d.data() as FirestoreOrderDoc),
          id: d.id,
        }));
        cloudOrders.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

        // Preserve any guest order created before sign-in if not already in cloud
        const cloudOrderIds = new Set(cloudOrders.map((o) => o.id));
        const newGuestOrders = guestSnapshot.orders.filter(
          (o) => !cloudOrderIds.has(o.id)
        );
        const mergedOrders: Order[] = [...newGuestOrders, ...cloudOrders];

        const resolvedName =
          pendingProfile?.name || cloudData.name || fbUser.displayName || fallbackName;
        const resolvedPhone =
          pendingProfile?.phone || cloudData.phone || guestSnapshot.user.phone || '';
        const resolvedLocation =
          cloudData.location?.city ? cloudData.location : guestSnapshot.location;

        pendingSignupProfileRef.current = null;

        setPersisted((prev) => ({
          ...prev,
          cart: mergedCart,
          savedForLater: mergedSaved,
          addresses: mergedAddresses,
          orders: mergedOrders,
          location: resolvedLocation,
          user: {
            uid,
            name: resolvedName,
            email: fbUser.email || cloudData.email || '',
            phone: resolvedPhone,
            role: cloudData.role || 'customer',
            isSignedIn: true,
          },
        }));

        // Persist merged state back to users/{uid} without clobbering existing createdAt
        await setDoc(
          userDocRef,
          stripUndefined({
            uid,
            name: resolvedName,
            email: fbUser.email || cloudData.email || '',
            phone: resolvedPhone,
            role: cloudData.role || 'customer',
            createdAt: cloudData.createdAt || Date.now(),
            cart: mergedCart,
            savedForLater: mergedSaved,
            addresses: mergedAddresses,
            location: resolvedLocation,
            updatedAt: Date.now(),
          }),
          { merge: true }
        );

        // Upload any guest orders placed prior to logging in
        for (const guestOrder of newGuestOrders) {
          await setDoc(
            doc(db, 'users', uid, 'orders', guestOrder.id),
            stripUndefined({
              ...guestOrder,
              createdAt: Date.now(),
            })
          );
        }

        hydratedUidRef.current = uid;
      } catch (err) {
        console.error('Failed to sync Pi Wave data from Firestore:', err);
        showToast(
          'Signed in, but cloud sync could not complete. Check Firestore rules if needed.'
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Debounced sync of cart, savedForLater, addresses, and location to Firestore for signed-in users
  useEffect(() => {
    const uid = persisted.user.uid;
    if (!persisted.user.isSignedIn || !uid || hydratedUidRef.current !== uid) {
      return;
    }

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }

    syncTimerRef.current = window.setTimeout(async () => {
      try {
        await setDoc(
          doc(db, 'users', uid),
          stripUndefined({
            name: persisted.user.name,
            email: persisted.user.email,
            phone: persisted.user.phone,
            cart: persisted.cart,
            savedForLater: persisted.savedForLater,
            addresses: persisted.addresses,
            location: persisted.location,
            updatedAt: Date.now(),
          }),
          { merge: true }
        );
      } catch (err) {
        console.error('Error syncing cart/profile to Firestore:', err);
      }
    }, 450);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [
    persisted.user.isSignedIn,
    persisted.user.uid,
    persisted.user.name,
    persisted.user.email,
    persisted.user.phone,
    persisted.cart,
    persisted.savedForLater,
    persisted.addresses,
    persisted.location,
  ]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const navigateToAccount = (initialTab?: 'signin' | 'signup') => {
    setView({ name: 'account', initialTab });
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
            {
              key,
              productId,
              quantity: Math.min(10, quantity),
              selectedColor: color,
              selectedSize: size,
              unitPrice,
            },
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
            {
              key,
              productId,
              quantity: Math.min(10, quantity),
              selectedColor: color,
              selectedSize: size,
              unitPrice,
            },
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

    const currentUid = persisted.user.isSignedIn ? persisted.user.uid : undefined;

    setPersisted((prev) => ({
      ...prev,
      cart: [],
      orders: [order, ...prev.orders],
    }));

    if (currentUid) {
      setDoc(
        doc(db, 'users', currentUid, 'orders', order.id),
        stripUndefined({
          ...order,
          createdAt: Date.now(),
        })
      ).catch((err) => {
        console.error('Failed to persist order to Firestore:', err);
      });
    }

    return order;
  };

  const setLocation = (location: LocationInfo) => {
    setPersisted((prev) => ({ ...prev, location }));
    showToast(`Delivery location updated to ${location.city} (${location.pincode})`);
  };

  const signInWithEmail = async (email: string, password: string): Promise<void> => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast(`Welcome back, ${cred.user.displayName || email.trim().split('@')[0]}`);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string,
    phone = ''
  ): Promise<void> => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    pendingSignupProfileRef.current = { name: cleanName, phone: cleanPhone };
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      const now = Date.now();
      try {
        await setDoc(
          doc(db, 'users', cred.user.uid),
          stripUndefined({
            uid: cred.user.uid,
            name: cleanName || cleanEmail.split('@')[0],
            email: cleanEmail,
            phone: cleanPhone,
            role: 'customer',
            createdAt: now,
            updatedAt: now,
          }),
          { merge: true }
        );
      } catch (firestoreErr) {
        console.error('Auth succeeded, but initial Firestore profile write failed:', firestoreErr);
      }
      setPersisted((prev) => ({
        ...prev,
        user: {
          uid: cred.user.uid,
          name: cleanName || cleanEmail.split('@')[0],
          email: cleanEmail,
          phone: cleanPhone,
          role: 'customer',
          isSignedIn: true,
        },
      }));
      showToast(`Account created! Welcome to Pi Wave, ${cleanName || 'Member'}`);
    } catch (err) {
      pendingSignupProfileRef.current = null;
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      hydratedUidRef.current = null;
      await firebaseSignOut(auth);
      setPersisted((prev) => ({
        ...prev,
        cart: [],
        savedForLater: [],
        orders: [],
        user: { name: '', email: '', phone: '', isSignedIn: false },
      }));
      showToast('Signed out of Pi Wave');
    } catch (err) {
      console.error('Error signing out:', err);
      showToast('Could not sign out. Please try again.');
    }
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
        authReady,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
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
