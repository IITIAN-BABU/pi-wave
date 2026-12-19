export type Category =
  | 'All'
  | 'Electronics'
  | 'Mobiles'
  | 'Fashion'
  | 'Home & Kitchen'
  | 'Books';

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
  category: Exclude<Category, 'All'>;
  price: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  ratingBreakdown: [number, number, number, number, number]; // [5*, 4*, 3*, 2*, 1*] percentages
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
  key: string; // productId::color::size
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

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  pincode: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  isDefault?: boolean;
}

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';

export interface Order {
  id: string;
  placedAt: string;
  deliveryEstimate: string;
  status: 'Confirmed' | 'Preparing Dispatch' | 'Shipped' | 'Delivered';
  items: CartItem[];
  address: Address;
  paymentMethod: PaymentMethod;
  paymentDetail: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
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

export type PageView =
  | { name: 'home' }
  | { name: 'listing' }
  | { name: 'product'; productId: string }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'orders'; highlightedOrderId?: string }
  | { name: 'account'; initialTab?: 'signin' | 'signup' };

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  imageUrl: string;
  categoryTarget: Category;
  dealsOnly?: boolean;
  hasLeftMask?: boolean;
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
