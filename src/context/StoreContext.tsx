import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { PRODUCTS } from '../data/catalog';
import {
  DEFAULT_BANNER_DOCS,
  DEFAULT_CATEGORY_DOCS,
  DEFAULT_COUPONS,
  DEFAULT_STORE_SETTINGS,
  stripUndefined,
} from '../data/defaults';
import { isAdminEmail } from '../types';
import type {
  AccountSection,
  Address,
  CartItem,
  Category,
  CouponDoc,
  FilterState,
  HeroSlide,
  LocationInfo,
  Order,
  PageView,
  PaymentMethod,
  Product,
  ProductReview,
  SavedItem,
  StoreCategoryDoc,
  StoreSettingsDoc,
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

function isLegacyMockAddress(addr?: Address | null): boolean {
  if (!addr) return true;
  return (
    (addr.id === 'addr-1' || addr.id === 'addr-2') &&
    addr.fullName.trim().toLowerCase() === 'aarav sharma'
  );
}

function normalizeDefaultAddresses(list: Address[]): Address[] {
  const clean = list.filter((a) => !isLegacyMockAddress(a));
  if (clean.length === 0) return [];
  let foundDefault = false;
  const normalized = clean.map((addr) => {
    if (addr.isDefault && !foundDefault) {
      foundDefault = true;
      return { ...addr, isDefault: true };
    }
    return { ...addr, isDefault: false };
  });
  if (!foundDefault) {
    normalized[0] = { ...normalized[0], isDefault: true };
  }
  return normalized;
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
    addresses: [],
    location: { city: '', pincode: '' },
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
    const cleanedAddresses = Array.isArray(parsed.addresses)
      ? normalizeDefaultAddresses(parsed.addresses)
      : [];
    const hasLegacyOnlyLocation =
      cleanedAddresses.length === 0 &&
      parsed.location?.city === 'Mumbai' &&
      parsed.location?.pincode === '400001';
    return {
      cart: Array.isArray(parsed.cart) ? parsed.cart : fallback.cart,
      savedForLater: Array.isArray(parsed.savedForLater) ? parsed.savedForLater : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      addresses: cleanedAddresses,
      location:
        !hasLegacyOnlyLocation && parsed.location?.city && parsed.location?.pincode
          ? parsed.location
          : cleanedAddresses[0]
          ? { city: cleanedAddresses[0].city, pincode: cleanedAddresses[0].pincode }
          : { city: '', pincode: '' },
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
  const cleanCloud = cloudAddresses.filter((a) => !isLegacyMockAddress(a));
  const cleanGuest = guestAddresses.filter((a) => !isLegacyMockAddress(a));
  const seen = new Set(
    cleanCloud.map((a) => `${a.line1.trim().toLowerCase()}::${a.pincode.trim()}`)
  );
  const merged = [...cleanCloud];
  for (const addr of cleanGuest) {
    const sig = `${addr.line1.trim().toLowerCase()}::${addr.pincode.trim()}`;
    if (!seen.has(sig)) {
      seen.add(sig);
      merged.push(addr);
    }
  }
  return normalizeDefaultAddresses(merged);
}

export const PREVIEW_GOOGLE_AUTH_MESSAGE =
  'Google Sign-In popup is restricted in this preview window. Please use Email/Password below, or test Google Sign-In on the live site.';

const PREVIEW_RESTRICTED_AUTH_CODES = new Set([
  'auth/unauthorized-domain',
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);

function isEmbeddedPreview(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  if (PREVIEW_RESTRICTED_AUTH_CODES.has(code)) {
    return PREVIEW_GOOGLE_AUTH_MESSAGE;
  }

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
      return 'This sign-in method is not enabled yet in Firebase Console.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before finishing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window was opened. Please try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    default:
      if (error instanceof Error && error.message) {
        return error.message.replace(/^Firebase:\s*/i, '');
      }
      return 'Authentication failed. Please try again.';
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
  navigateToAccount: (initialTab?: 'signin' | 'signup', section?: AccountSection) => void;
  navigateToAdmin: () => void;

  filters: FilterState;
  updateFilters: (patch: Partial<FilterState>) => void;
  resetFilters: () => void;
  allProducts: Product[];
  cloudProductsLoaded: boolean;
  hasCloudProducts: boolean;
  storeCategories: StoreCategoryDoc[];
  hasCloudCategories: boolean;
  categoryNames: Category[];
  heroSlides: HeroSlide[];
  allBanners: HeroSlide[];
  hasCloudBanners: boolean;
  coupons: CouponDoc[];
  hasCloudCoupons: boolean;
  storeSettings: StoreSettingsDoc;
  filteredProducts: Product[];
  getProductById: (productId: string) => Product | undefined;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartMrpTotal: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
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
  defaultAddress: Address | undefined;
  addAddress: (address: Omit<Address, 'id'>) => Address;
  updateAddress: (id: string, address: Omit<Address, 'id'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  location: LocationInfo;
  setLocation: (location: LocationInfo) => void;
  user: UserProfile;
  isAdmin: boolean;
  authReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
    phone?: string
  ) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateUserProfile: (name: string, phone: string) => Promise<void>;
  signOut: () => Promise<void>;

  addReview: (
    productId: string,
    rating: number,
    title: string,
    body: string
  ) => void;
  getProductWithReviews: (productId: string) => Product | undefined;

  toast: ToastMessage | null;
  showToast: (text: string, actionLabel?: string, onAction?: () => void) => void;
  dismissToast: () => void;
  isLocationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/admin';
}

function syncUrlPath(nextPath: '/admin' | '/'): void {
  try {
    if (typeof window === 'undefined') return;
    const current = window.location.pathname.replace(/\/+$/, '') || '/';
    if (current !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  } catch {
    // Ignore history API errors in restricted sandbox frames
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadState());
  const [view, setView] = useState<PageView>(() =>
    isAdminPath() ? { name: 'admin' } : { name: 'home' }
  );
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTER);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  // Live Firestore storefront collections (fall back gracefully to local seed data if empty)
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [cloudProductsLoaded, setCloudProductsLoaded] = useState(false);
  const [cloudCategories, setCloudCategories] = useState<StoreCategoryDoc[]>([]);
  const [cloudBanners, setCloudBanners] = useState<HeroSlide[]>([]);
  const [cloudCoupons, setCloudCoupons] = useState<CouponDoc[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettingsDoc>(DEFAULT_STORE_SETTINGS);

  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;

  const hydratedUidRef = useRef<string | null>(null);
  const pendingSignupProfileRef = useRef<{ name: string; phone: string } | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const addressesUnsubRef = useRef<(() => void) | null>(null);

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

  const showToast = (text: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ id: Date.now(), text, actionLabel, onAction });
  };

  // Subscribe to public storefront collections in Firestore (with graceful fallbacks)
  useEffect(() => {
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const list: Product[] = snap.docs.map((d) => {
          const data = d.data() as Partial<Product>;
          return {
            id: d.id,
            sku: data.sku || `PW-${d.id.slice(0, 6).toUpperCase()}`,
            title: data.title || 'Untitled Product',
            shortTitle: data.shortTitle || data.title || 'Product',
            brand: data.brand || 'Pi Wave',
            category: data.category || 'Electronics',
            price: Number(data.price ?? 0),
            mrp: Number(data.mrp ?? data.price ?? 0),
            rating: Number(data.rating ?? 4.5),
            reviewCount: Number(data.reviewCount ?? 0),
            ratingBreakdown: Array.isArray(data.ratingBreakdown) && data.ratingBreakdown.length === 5
              ? (data.ratingBreakdown as [number, number, number, number, number])
              : [70, 18, 7, 3, 2],
            inStock: data.inStock !== false,
            stockCount: Number(data.stockCount ?? 10),
            fastDelivery: data.fastDelivery !== false,
            deliveryDays: Number(data.deliveryDays ?? 2),
            badge: data.badge,
            visualKind: data.visualKind || 'photo',
            imageUrl: data.imageUrl || '',
            galleryAngles:
              Array.isArray(data.galleryAngles) && data.galleryAngles.length > 0
                ? data.galleryAngles
                : [{ label: 'Front View', filterClass: '' }],
            colors:
              Array.isArray(data.colors) && data.colors.length > 0
                ? data.colors
                : [{ name: 'Default', hex: '#232F3E', priceDelta: 0 }],
            sizes: Array.isArray(data.sizes) ? data.sizes : undefined,
            highlights: Array.isArray(data.highlights) ? data.highlights : [],
            description: data.description || '',
            specs: data.specs && typeof data.specs === 'object' ? data.specs : {},
            bankOffers: Array.isArray(data.bankOffers)
              ? data.bankOffers
              : ['10% Instant Discount on HDFC & ICICI Bank Cards.'],
            emiMonthly: Number(data.emiMonthly ?? Math.max(1, Math.round(Number(data.price ?? 0) / 12))),
            reviews: Array.isArray(data.reviews) ? data.reviews : [],
            isTodaysDeal: Boolean(data.isTodaysDeal),
            isBestSeller: Boolean(data.isBestSeller),
            isTrending: Boolean(data.isTrending),
            bookMeta: data.bookMeta,
          };
        });
        setCloudProducts(list);
        setCloudProductsLoaded(true);
      },
      (err) => {
        console.warn('Firestore products read unavailable; using local catalog fallback:', err.message);
        setCloudProductsLoaded(true);
      }
    );

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const list: StoreCategoryDoc[] = snap.docs
          .map((d) => {
            const data = d.data() as Partial<StoreCategoryDoc>;
            return {
              id: d.id,
              name: data.name || 'Category',
              iconUrl: data.iconUrl || '',
              active: data.active !== false,
              order: Number(data.order ?? 99),
            };
          })
          .sort((a, b) => a.order - b.order);
        setCloudCategories(list);
      },
      (err) => {
        console.warn('Firestore categories read unavailable; using defaults:', err.message);
      }
    );

    const unsubBanners = onSnapshot(
      collection(db, 'banners'),
      (snap) => {
        const list: HeroSlide[] = snap.docs
          .map((d) => {
            const data = d.data() as Partial<HeroSlide>;
            return {
              id: d.id,
              eyebrow: data.eyebrow || '',
              headline: data.headline || 'Featured Offer',
              subcopy: data.subcopy || '',
              ctaLabel: data.ctaLabel || 'Shop Now',
              imageUrl: data.imageUrl || '',
              mobileImageUrl: data.mobileImageUrl || '',
              categoryTarget: data.categoryTarget || 'All',
              dealsOnly: Boolean(data.dealsOnly),
              hasLeftMask: data.hasLeftMask !== false,
              active: data.active !== false,
              order: Number(data.order ?? 99),
            };
          })
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setCloudBanners(list);
      },
      (err) => {
        console.warn('Firestore banners read unavailable; using defaults:', err.message);
      }
    );

    const unsubCoupons = onSnapshot(
      collection(db, 'coupons'),
      (snap) => {
        const list: CouponDoc[] = snap.docs.map((d) => {
          const data = d.data() as Partial<CouponDoc>;
          return {
            id: d.id,
            code: String(data.code || '').toUpperCase(),
            type: data.type === 'flat' ? 'flat' : 'percent',
            value: Number(data.value ?? 0),
            minOrder: Number(data.minOrder ?? 0),
            maxDiscount: data.maxDiscount ? Number(data.maxDiscount) : undefined,
            active: data.active !== false,
          };
        });
        setCloudCoupons(list);
      },
      (err) => {
        console.warn('Firestore coupons read unavailable; using defaults:', err.message);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<StoreSettingsDoc>;
          setStoreSettings({
            brandName: data.brandName || DEFAULT_STORE_SETTINGS.brandName,
            announcementBar: data.announcementBar ?? DEFAULT_STORE_SETTINGS.announcementBar,
            deliveryFee:
              typeof data.deliveryFee === 'number'
                ? data.deliveryFee
                : DEFAULT_STORE_SETTINGS.deliveryFee,
            freeDeliveryThreshold:
              typeof data.freeDeliveryThreshold === 'number'
                ? data.freeDeliveryThreshold
                : DEFAULT_STORE_SETTINGS.freeDeliveryThreshold,
            supportPhone: data.supportPhone || DEFAULT_STORE_SETTINGS.supportPhone,
            supportEmail: data.supportEmail || DEFAULT_STORE_SETTINGS.supportEmail,
            maintenanceMode: Boolean(data.maintenanceMode),
            bannerAutoSlideSeconds:
              typeof data.bannerAutoSlideSeconds === 'number' && data.bannerAutoSlideSeconds >= 2
                ? data.bannerAutoSlideSeconds
                : DEFAULT_STORE_SETTINGS.bannerAutoSlideSeconds,
          });
        }
      },
      (err) => {
        console.warn('Firestore store settings unavailable; using defaults:', err.message);
      }
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubBanners();
      unsubCoupons();
      unsubSettings();
    };
  }, []);

  // Handle Google Sign-In redirect result (fallback when popups are blocked)
  useEffect(() => {
    let active = true;
    getRedirectResult(auth)
      .then((result) => {
        if (!active || !result?.user) return;
        const firstName =
          result.user.displayName?.trim().split(' ')[0] ||
          result.user.email?.split('@')[0] ||
          'Member';
        showToast(`Welcome, ${firstName}!`);
      })
      .catch((err) => {
        if (!active) return;
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (PREVIEW_RESTRICTED_AUTH_CODES.has(code)) {
          return;
        }
        console.error('Google redirect sign-in failed:', err);
        showToast(formatFirebaseAuthError(err));
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth and hydrate/merge Firestore state on login
  useEffect(() => {
    const detachAddressesListener = () => {
      if (addressesUnsubRef.current) {
        addressesUnsubRef.current();
        addressesUnsubRef.current = null;
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      detachAddressesListener();

      if (!fbUser) {
        hydratedUidRef.current = null;
        setPersisted((prev) => ({
          ...prev,
          user: { name: '', email: '', phone: '', photoURL: '', isSignedIn: false },
        }));
        setAuthReady(true);
        return;
      }

      const uid = fbUser.uid;
      const pendingProfile = pendingSignupProfileRef.current;
      const fallbackName =
        pendingProfile?.name ||
        fbUser.displayName ||
        (fbUser.email ? fbUser.email.split('@')[0] : 'Pi Wave User');
      const authPhotoURL = fbUser.photoURL || '';

      setPersisted((prev) => ({
        ...prev,
        user: {
          uid,
          name: fallbackName,
          email: fbUser.email || prev.user.email,
          phone: pendingProfile?.phone || prev.user.phone || '',
          photoURL: authPhotoURL || prev.user.photoURL || '',
          role: isAdminEmail(fbUser.email) ? 'admin' : 'customer',
          isSignedIn: true,
        },
      }));

      try {
        const userDocRef = doc(db, 'users', uid);
        const ordersColRef = collection(db, 'users', uid, 'orders');
        const addressesColRef = collection(db, 'users', uid, 'addresses');

        const [userSnap, ordersSnap, addressesSnap] = await Promise.all([
          getDoc(userDocRef),
          getDocs(query(ordersColRef, limit(50))),
          getDocs(query(addressesColRef, limit(50))),
        ]);

        const docExists = userSnap.exists();
        const cloudData = docExists
          ? (userSnap.data() as {
              uid?: string;
              name?: string;
              email?: string;
              phone?: string;
              photoURL?: string;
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

        const subColAddresses: Address[] = addressesSnap.docs.map((d) => ({
          ...(d.data() as Address),
          id: d.id,
        }));
        const docArrayAddresses: Address[] = Array.isArray(cloudData.addresses)
          ? cloudData.addresses
          : [];
        const cloudCombined = mergeAddresses(subColAddresses, docArrayAddresses);
        const mergedAddresses = mergeAddresses(cloudCombined, guestSnapshot.addresses);

        const cloudOrders: Order[] = ordersSnap.docs.map((d) => ({
          ...(d.data() as Order),
          id: d.id,
        }));
        cloudOrders.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

        const cloudOrderIds = new Set(cloudOrders.map((o) => o.id));
        const newGuestOrders = guestSnapshot.orders.filter(
          (o) => !cloudOrderIds.has(o.id)
        );
        const mergedOrders: Order[] = [...newGuestOrders, ...cloudOrders];

        const existingName = cloudData.name?.trim();
        const resolvedName =
          pendingProfile?.name ||
          (existingName && existingName !== 'Pi Wave User' ? existingName : '') ||
          fbUser.displayName?.trim() ||
          existingName ||
          fallbackName ||
          'Pi Wave User';
        const resolvedPhone =
          pendingProfile?.phone || cloudData.phone || guestSnapshot.user.phone || '';
        const resolvedPhotoURL = cloudData.photoURL || authPhotoURL || '';
        const defaultAddr =
          mergedAddresses.find((a) => a.isDefault) ?? mergedAddresses[0];
        const resolvedLocation: LocationInfo = defaultAddr
          ? { city: defaultAddr.city, pincode: defaultAddr.pincode }
          : cloudData.location?.city && cloudData.location?.pincode
          ? cloudData.location
          : { city: '', pincode: '' };
        const resolvedRole: 'customer' | 'admin' = isAdminEmail(fbUser.email)
          ? 'admin'
          : cloudData.role || 'customer';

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
            photoURL: resolvedPhotoURL,
            role: resolvedRole,
            isSignedIn: true,
          },
        }));

        await setDoc(
          userDocRef,
          stripUndefined({
            uid,
            name: resolvedName,
            email: fbUser.email || cloudData.email || '',
            phone: resolvedPhone,
            photoURL: resolvedPhotoURL,
            role: resolvedRole,
            createdAt: docExists && cloudData.createdAt ? cloudData.createdAt : Date.now(),
            cart: mergedCart,
            savedForLater: mergedSaved,
            addresses: mergedAddresses,
            location: resolvedLocation,
            updatedAt: Date.now(),
          }),
          { merge: true }
        );

        // Migrate any merged addresses into users/{uid}/addresses subcollection
        const existingSubIds = new Set(subColAddresses.map((a) => a.id));
        for (const addr of mergedAddresses) {
          if (!existingSubIds.has(addr.id)) {
            await setDoc(doc(db, 'users', uid, 'addresses', addr.id), stripUndefined(addr)).catch(
              (err) => console.error('Failed to sync address to subcollection:', err)
            );
          }
        }

        // Remove legacy mock addresses from subcollection if any existed
        for (const old of subColAddresses) {
          if (isLegacyMockAddress(old)) {
            deleteDoc(doc(db, 'users', uid, 'addresses', old.id)).catch(() => {});
          }
        }

        for (const guestOrder of newGuestOrders) {
          const orderPayload = stripUndefined({
            ...guestOrder,
            customerUid: uid,
            customerName: resolvedName,
            customerEmail: fbUser.email || '',
            customerPhone: guestOrder.address.phone || resolvedPhone,
            createdAt: guestOrder.createdAt || Date.now(),
          });
          await setDoc(doc(db, 'users', uid, 'orders', guestOrder.id), orderPayload);
          setDoc(doc(db, 'orders', guestOrder.id), orderPayload, { merge: true }).catch(() => {});
        }

        hydratedUidRef.current = uid;

        // Live real-time listener for user addresses across devices/tabs
        addressesUnsubRef.current = onSnapshot(
          addressesColRef,
          (snap) => {
            const liveList = normalizeDefaultAddresses(
              snap.docs.map((d) => ({
                ...(d.data() as Address),
                id: d.id,
              }))
            );
            const liveDefault = liveList.find((a) => a.isDefault) ?? liveList[0];
            setPersisted((prev) => ({
              ...prev,
              addresses: liveList,
              location: liveDefault
                ? { city: liveDefault.city, pincode: liveDefault.pincode }
                : { city: '', pincode: '' },
            }));
          },
          (err) => {
            console.warn('Firestore addresses live sync unavailable:', err.message);
          }
        );
      } catch (err) {
        console.error('Failed to sync Pi Wave data from Firestore:', err);
        showToast(
          'Signed in, but cloud sync could not complete. Check Firestore rules if needed.'
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      detachAddressesListener();
      unsubscribe();
    };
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
            photoURL: persisted.user.photoURL || '',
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
    persisted.user.photoURL,
    persisted.cart,
    persisted.savedForLater,
    persisted.addresses,
    persisted.location,
  ]);

  useEffect(() => {
    const handlePopState = () => {
      if (isAdminPath()) {
        setView({ name: 'admin' });
      } else {
        setView((prev) => (prev.name === 'admin' ? { name: 'home' } : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = () => {
    syncUrlPath('/');
    setView({ name: 'home' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToListing = (overrides?: Partial<FilterState>) => {
    syncUrlPath('/');
    setFilters({
      ...DEFAULT_FILTER,
      ...(overrides ?? {}),
    });
    setView({ name: 'listing' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToProduct = (productId: string) => {
    syncUrlPath('/');
    setView({ name: 'product', productId });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToCart = () => {
    syncUrlPath('/');
    setView({ name: 'cart' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToCheckout = () => {
    syncUrlPath('/');
    setView({ name: 'checkout' });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToOrders = (highlightedOrderId?: string) => {
    syncUrlPath('/');
    setView({ name: 'orders', highlightedOrderId });
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const navigateToAccount = (initialTab?: 'signin' | 'signup', section?: AccountSection) => {
    syncUrlPath('/');
    if (section === 'addresses' && !persistedRef.current.user.isSignedIn) {
      setView({ name: 'account', initialTab: 'signin' });
    } else {
      setView({ name: 'account', initialTab, section });
    }
    setMobileMenuOpen(false);
    scrollToTop();
  };

  const handleSetLocationModalOpen = (open: boolean) => {
    if (open && !persistedRef.current.user.isSignedIn) {
      navigateToAccount('signin');
      return;
    }
    setLocationModalOpen(open);
  };

  const navigateToAdmin = () => {
    syncUrlPath('/admin');
    setView({ name: 'admin' });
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

  const baseProducts = cloudProducts.length > 0 ? cloudProducts : PRODUCTS;
  const storeCategories =
    cloudCategories.length > 0 ? cloudCategories : DEFAULT_CATEGORY_DOCS;
  const allBanners = cloudBanners.length > 0 ? cloudBanners : DEFAULT_BANNER_DOCS;
  const heroSlides = useMemo(() => {
    const active = allBanners.filter((b) => b.active !== false);
    return active.length > 0 ? active : DEFAULT_BANNER_DOCS;
  }, [allBanners]);
  const coupons = cloudCoupons.length > 0 ? cloudCoupons : DEFAULT_COUPONS;

  const categoryNames = useMemo<Category[]>(() => {
    const activeNames = storeCategories
      .filter((c) => c.active !== false)
      .map((c) => c.name);
    return ['All', ...activeNames];
  }, [storeCategories]);

  const allProducts = useMemo<Product[]>(() => {
    return baseProducts.map((p) => {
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
  }, [baseProducts, persisted.customReviews]);

  const getProductByIdLive = (productId: string): Product | undefined => {
    return allProducts.find((p) => p.id === productId);
  };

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
    const product = getProductByIdLive(productId);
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
    const product = getProductByIdLive(productId);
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
        const product = getProductByIdLive(item.productId);
        return sum + (product?.mrp ?? item.unitPrice) * item.quantity;
      }, 0),
    [persisted.cart, allProducts]
  );

  const freeDeliveryThreshold = storeSettings.freeDeliveryThreshold;
  const deliveryFee =
    cartSubtotal === 0 || cartSubtotal >= freeDeliveryThreshold
      ? 0
      : storeSettings.deliveryFee;

  const syncAddressesToCloud = (nextList: Address[], deletedId?: string) => {
    const uid = persistedRef.current.user.isSignedIn ? persistedRef.current.user.uid : undefined;
    if (!uid) return;
    if (deletedId) {
      deleteDoc(doc(db, 'users', uid, 'addresses', deletedId)).catch((err) =>
        console.error('Failed to delete address in Firestore:', err)
      );
    }
    for (const addr of nextList) {
      setDoc(doc(db, 'users', uid, 'addresses', addr.id), stripUndefined(addr)).catch((err) =>
        console.error('Failed to save address in Firestore:', err)
      );
    }
  };

  const addAddress = (address: Omit<Address, 'id'>): Address => {
    const createdId = `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const prevList = persistedRef.current.addresses;
    const makeDefault = Boolean(address.isDefault) || prevList.length === 0;
    const created: Address = {
      ...address,
      id: createdId,
      isDefault: makeDefault,
    };
    const nextList = makeDefault
      ? [created, ...prevList.map((a) => ({ ...a, isDefault: false }))]
      : [...prevList, created];
    const normalized = normalizeDefaultAddresses(nextList);
    const defaultItem = normalized.find((a) => a.isDefault) ?? normalized[0];

    setPersisted((prev) => ({
      ...prev,
      addresses: normalized,
      location: defaultItem
        ? { city: defaultItem.city, pincode: defaultItem.pincode }
        : prev.location,
    }));
    syncAddressesToCloud(normalized);
    showToast(`Saved delivery address for ${created.city}`);
    return created;
  };

  const updateAddress = (id: string, address: Omit<Address, 'id'>) => {
    const prevList = persistedRef.current.addresses;
    const updatedItem: Address = {
      ...address,
      id,
      isDefault: Boolean(address.isDefault),
    };
    const nextList = prevList.map((a) => {
      if (a.id === id) return updatedItem;
      return updatedItem.isDefault ? { ...a, isDefault: false } : a;
    });
    const normalized = normalizeDefaultAddresses(nextList);
    const defaultItem = normalized.find((a) => a.isDefault) ?? normalized[0];

    setPersisted((prev) => ({
      ...prev,
      addresses: normalized,
      location: defaultItem
        ? { city: defaultItem.city, pincode: defaultItem.pincode }
        : { city: '', pincode: '' },
    }));
    syncAddressesToCloud(normalized);
    showToast(`Updated address for ${updatedItem.city}`);
  };

  const deleteAddress = (id: string) => {
    const prevList = persistedRef.current.addresses;
    const filtered = prevList.filter((a) => a.id !== id);
    const normalized = normalizeDefaultAddresses(filtered);
    const defaultItem = normalized.find((a) => a.isDefault) ?? normalized[0];

    setPersisted((prev) => ({
      ...prev,
      addresses: normalized,
      location: defaultItem
        ? { city: defaultItem.city, pincode: defaultItem.pincode }
        : { city: '', pincode: '' },
    }));
    syncAddressesToCloud(normalized, id);
    showToast('Address removed');
  };

  const setDefaultAddress = (id: string) => {
    const prevList = persistedRef.current.addresses;
    const target = prevList.find((a) => a.id === id);
    if (!target) return;
    const nextList = prevList.map((a) => ({
      ...a,
      isDefault: a.id === id,
    }));
    setPersisted((prev) => ({
      ...prev,
      addresses: nextList,
      location: { city: target.city, pincode: target.pincode },
    }));
    syncAddressesToCloud(nextList);
    showToast(`Delivering to ${target.city} - ${target.pincode}`);
  };

  const placeOrder = (
    address: Address,
    paymentMethod: PaymentMethod,
    paymentDetail: string,
    promoDiscount = 0
  ): Order => {
    const subtotal = cartSubtotal;
    const fee = subtotal >= freeDeliveryThreshold ? 0 : storeSettings.deliveryFee;
    const discount = Math.min(subtotal, promoDiscount);
    const total = Math.max(0, subtotal - discount + fee);
    const createdAt = Date.now();
    const currentUid = persisted.user.isSignedIn ? persisted.user.uid : undefined;

    const order: Order = {
      id: generateOrderId(),
      placedAt: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      deliveryEstimate: `Arriving ${getFullDeliveryDate(2)}`,
      status: 'Pending',
      items: [...persisted.cart],
      address,
      paymentMethod,
      paymentDetail,
      subtotal,
      discount,
      deliveryFee: fee,
      total,
      customerUid: currentUid,
      customerName: persisted.user.name || address.fullName,
      customerEmail: persisted.user.email || '',
      customerPhone: address.phone || persisted.user.phone || '',
      createdAt,
    };

    setPersisted((prev) => ({
      ...prev,
      cart: [],
      orders: [order, ...prev.orders],
    }));

    const payload = stripUndefined(order);

    // Save to global orders collection for Admin Orders Manager
    setDoc(doc(db, 'orders', order.id), payload).catch((err) => {
      console.error('Failed to write order to global orders collection:', err);
    });

    // Save to user subcollection for cross-device customer order history
    if (currentUid) {
      setDoc(doc(db, 'users', currentUid, 'orders', order.id), payload).catch((err) => {
        console.error('Failed to persist order to user subcollection:', err);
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

  const signInWithGoogle = async (): Promise<void> => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const cred = await signInWithPopup(auth, provider);
      const firstName =
        cred.user.displayName?.trim().split(' ')[0] ||
        cred.user.email?.split('@')[0] ||
        'Member';
      showToast(`Welcome, ${firstName}!`);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (PREVIEW_RESTRICTED_AUTH_CODES.has(code)) {
        if (code === 'auth/popup-blocked' && !isEmbeddedPreview()) {
          showToast('Popup blocked — redirecting to Google Sign-In...');
          try {
            await signInWithRedirect(auth, provider);
            return;
          } catch (redirectErr) {
            throw new Error(formatFirebaseAuthError(redirectErr));
          }
        }
        throw new Error(PREVIEW_GOOGLE_AUTH_MESSAGE);
      }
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
      const role: 'customer' | 'admin' = isAdminEmail(cleanEmail) ? 'admin' : 'customer';
      try {
        await setDoc(
          doc(db, 'users', cred.user.uid),
          stripUndefined({
            uid: cred.user.uid,
            name: cleanName || cleanEmail.split('@')[0],
            email: cleanEmail,
            phone: cleanPhone,
            role,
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
          role,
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
      if (addressesUnsubRef.current) {
        addressesUnsubRef.current();
        addressesUnsubRef.current = null;
      }
      hydratedUidRef.current = null;
      await firebaseSignOut(auth);
      setPersisted((prev) => ({
        ...prev,
        cart: [],
        savedForLater: [],
        orders: [],
        addresses: [],
        location: { city: '', pincode: '' },
        user: { name: '', email: '', phone: '', photoURL: '', isSignedIn: false },
      }));
      setLocationModalOpen(false);
      syncUrlPath('/');
      setView({ name: 'home' });
      showToast('Signed out of Pi Wave');
    } catch (err) {
      console.error('Error signing out:', err);
      showToast('Could not sign out. Please try again.');
    }
  };

  const updateUserProfile = async (name: string, phone: string): Promise<void> => {
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    if (!cleanName) {
      throw new Error('Please enter your full name.');
    }
    if (cleanPhone && !/^[6-9]\d{9}$/.test(cleanPhone)) {
      throw new Error('Please enter a valid 10-digit Indian mobile number.');
    }

    const activeUser = auth.currentUser;
    if (!activeUser) {
      throw new Error('Please sign in to update your profile.');
    }

    await updateProfile(activeUser, { displayName: cleanName });
    await setDoc(
      doc(db, 'users', activeUser.uid),
      {
        name: cleanName,
        phone: cleanPhone,
        updatedAt: Date.now(),
      },
      { merge: true }
    );

    setPersisted((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        name: cleanName,
        phone: cleanPhone,
      },
    }));
    showToast('Profile updated');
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
      city: persisted.location.city || 'India',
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

  const isAdmin = persisted.user.isSignedIn && isAdminEmail(persisted.user.email);
  const defaultAddress = useMemo(
    () => persisted.addresses.find((a) => a.isDefault) ?? persisted.addresses[0],
    [persisted.addresses]
  );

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
        navigateToAdmin,
        filters,
        updateFilters,
        resetFilters,
        allProducts,
        cloudProductsLoaded,
        hasCloudProducts: cloudProducts.length > 0,
        storeCategories,
        hasCloudCategories: cloudCategories.length > 0,
        categoryNames,
        heroSlides,
        allBanners,
        hasCloudBanners: cloudBanners.length > 0,
        coupons,
        hasCloudCoupons: cloudCoupons.length > 0,
        storeSettings,
        filteredProducts,
        getProductById: getProductByIdLive,
        cart: persisted.cart,
        cartCount,
        cartSubtotal,
        cartMrpTotal,
        deliveryFee,
        freeDeliveryThreshold,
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
        defaultAddress,
        addAddress,
        updateAddress,
        deleteAddress,
        setDefaultAddress,
        location: persisted.location,
        setLocation,
        user: persisted.user,
        isAdmin,
        authReady,
        signInWithEmail,
        signInWithGoogle,
        signUpWithEmail,
        sendPasswordReset,
        updateUserProfile,
        signOut,
        addReview,
        getProductWithReviews,
        toast,
        showToast,
        dismissToast: () => setToast(null),
        isLocationModalOpen,
        setLocationModalOpen: handleSetLocationModalOpen,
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
