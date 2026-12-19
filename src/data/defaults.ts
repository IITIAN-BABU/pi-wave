import type {
  CouponDoc,
  StoreCategoryDoc,
  StoreSettingsDoc,
} from '../types';
import { CATEGORIES, HERO_SLIDES } from './catalog';

export const DEFAULT_STORE_SETTINGS: StoreSettingsDoc = {
  brandName: 'Pi Wave',
  announcementBar: '',
  deliveryFee: 49,
  freeDeliveryThreshold: 499,
  supportPhone: '+91 1800-102-7492',
  supportEmail: 'care@piwave.in',
  maintenanceMode: false,
  bannerAutoSlideSeconds: 5.5,
};

export const DEFAULT_COUPONS: CouponDoc[] = [
  {
    id: 'coupon-piwave10',
    code: 'PIWAVE10',
    type: 'percent',
    value: 10,
    minOrder: 0,
    maxDiscount: 1500,
    active: true,
  },
  {
    id: 'coupon-welcome500',
    code: 'WELCOME500',
    type: 'flat',
    value: 500,
    minOrder: 2000,
    active: true,
  },
];

export const DEFAULT_CATEGORY_DOCS: StoreCategoryDoc[] = CATEGORIES.filter(
  (c) => c !== 'All'
).map((name, idx) => ({
  id: `cat-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  name,
  iconUrl: '',
  active: true,
  order: idx,
}));

export const DEFAULT_BANNER_DOCS = HERO_SLIDES.map((s, idx) => ({
  ...s,
  mobileImageUrl: '',
  active: true,
  order: idx,
}));

export function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
