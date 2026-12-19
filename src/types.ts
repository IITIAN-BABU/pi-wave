export const ADMIN_EMAIL = 'rjmathematician0007@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export type Category = string;

export type VisualKind =
  | 'photo'
  | 'earbuds'
  | 'smartwatch'
  | 'laptop'
  | 'speaker'
  | 'keyboard'
  | 'monitor'
  | 'mobile-mid'
  | 'tablet'
  | 'shirt'
  | 'sneakers'
  | 'backpack'
  | 'sunglasses'
  | 'jacket'
  | 'air-purifier'
  | 'skillet'
  | 'desk-lamp'
  | 'bedsheet'
  | 'book';

export interface ColorVariant {
  name: string;
  hex: string;
  priceDelta?: number;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  city: string;
  verified: boolean;
  helpfulCount: number;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  shortTitle: string;
  brand: string;
  category: string;
  price: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  ratingBreakdown: [number, number, number, number, number];
  inStock: boolean;
  stockCount: number;
  fastDelivery: boolean;
  deliveryDays: number;
  badge?: string;
  visualKind: VisualKind;
  imageUrl?: string;
  galleryAngles: { label: string; filterClass: string; badge?: string }[];
  colors: ColorVariant[];
  sizes?: string[];
  highlights: string[];
  description: string;
  specs: Record<string, string>;
  bankOffers: string[];
  emiMonthly: number;
  reviews: ProductReview[];
  isTodaysDeal?: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  bookMeta?: {
    subtitle: string;
    author: string;
    accentColor: string;
    coverBg: string;
    textColor: string;
    motif: 'orbit' | 'waves' | 'grid' | 'peaks';
  };
}

export interface CartItem {
  key: string;
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize?: string;
  unitPrice: number;
}

export interface SavedItem {
  key: string;
  productId: string;
  selectedColor: string;
  selectedSize?: string;
  unitPrice: number;
}

export type AddressType = 'Home' | 'Work' | 'Other';

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  pincode: string;
  line1: string;
  line2: string;
  landmark?: string;
  city: string;
  state: string;
  addressType?: AddressType;
  isDefault?: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing Dispatch'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: string;
  placedAt: string;
  deliveryEstimate: string;
  status: OrderStatus;
  items: CartItem[];
  address: Address;
  paymentMethod: PaymentMethod;
  paymentDetail: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  customerUid?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  createdAt?: number;
}

export interface LocationInfo {
  city: string;
  pincode: string;
}

export interface UserProfile {
  uid?: string;
  name: string;
  email: string;
  phone: string;
  photoURL?: string;
  role?: 'customer' | 'admin';
  isSignedIn: boolean;
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating-desc';

export interface FilterState {
  query: string;
  category: Category;
  minPrice: number;
  maxPrice: number;
  minRating: number;
  brands: string[];
  fastDeliveryOnly: boolean;
  sortBy: SortOption;
  dealsOnly?: boolean;
  bestSellersOnly?: boolean;
}

export type AccountSection = 'overview' | 'orders' | 'addresses' | 'profile';

export type PageView =
  | { name: 'home' }
  | { name: 'listing' }
  | { name: 'product'; productId: string }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'orders'; highlightedOrderId?: string }
  | { name: 'account'; initialTab?: 'signin' | 'signup'; section?: AccountSection }
  | { name: 'admin' };

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  imageUrl: string;
  mobileImageUrl?: string;
  categoryTarget: Category;
  dealsOnly?: boolean;
  hasLeftMask?: boolean;
  active?: boolean;
  order?: number;
}

export interface StoreCategoryDoc {
  id: string;
  name: string;
  iconUrl?: string;
  active: boolean;
  order: number;
}

export interface CouponDoc {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  maxDiscount?: number;
  active: boolean;
}

export interface StoreSettingsDoc {
  brandName: string;
  announcementBar: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  supportPhone: string;
  supportEmail: string;
  maintenanceMode: boolean;
  bannerAutoSlideSeconds: number;
}

export interface QuadCategoryCard {
  id: string;
  title: string;
  ctaLabel: string;
  targetCategory: Category;
  dealsOnly?: boolean;
  items: {
    label: string;
    productId: string;
  }[];
}
