import React, { useMemo, useState } from 'react';
import {
  Check,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Category, SortOption } from '../types';
import { formatINR, getDeliveryDateLabel, getDiscountPercent } from '../utils/format';
import { ProductVisual } from './ProductVisual';
import { StarRating } from './StarRating';

const PRICE_PRESETS: { label: string; min: number; max: number }[] = [
  { label: 'All Prices', min: 0, max: 100000 },
  { label: 'Under ₹2,000', min: 0, max: 2000 },
  { label: '₹2,000 – ₹10,000', min: 2000, max: 10000 },
  { label: '₹10,000 – ₹30,000', min: 10000, max: 30000 },
  { label: 'Over ₹30,000', min: 30000, max: 100000 },
];

const RATING_OPTIONS = [4, 3, 2];

export const ProductListingPage: React.FC = () => {
  const {
    allProducts,
    categoryNames,
    filteredProducts,
    filters,
    updateFilters,
    resetFilters,
    navigateToProduct,
    addToCart,
    location,
  } = useStore();

  const [isMobileFilterOpen, setMobileFilterOpen] = useState(false);

  const availableBrands = useMemo(() => {
    const relevant =
      filters.category === 'All'
        ? allProducts
        : allProducts.filter((p) => p.category === filters.category);
    return Array.from(new Set(relevant.map((p) => p.brand))).sort();
  }, [allProducts, filters.category]);

  const toggleBrand = (brand: string) => {
    const exists = filters.brands.includes(brand);
    updateFilters({
      brands: exists
        ? filters.brands.filter((b) => b !== brand)
        : [...filters.brands, brand],
    });
  };

  const hasActiveFilters =
    filters.category !== 'All' ||
    filters.minPrice > 0 ||
    filters.maxPrice < 100000 ||
    filters.minRating > 0 ||
    filters.brands.length > 0 ||
    filters.fastDeliveryOnly ||
    filters.dealsOnly ||
    filters.bestSellersOnly;

  const FilterPanel = (
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between border-b border-[#EAEDED] pb-2.5">
        <h2 className="font-display font-bold text-base text-[#0F1111]">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Category */}
      <div>
        <h3 className="font-bold text-[13px] text-[#0F1111] mb-2">Category</h3>
        <ul className="space-y-1">
          {categoryNames.map((cat: Category) => {
            const active = filters.category === cat;
            return (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => updateFilters({ category: cat, brands: [] })}
                  className={`w-full text-left py-1 px-1.5 rounded text-[13px] transition-colors cursor-pointer ${
                    active
                      ? 'font-bold text-[#C7511F] bg-[#FFF8EB]'
                      : 'text-[#0F1111] hover:text-[#C7511F]'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Price Range */}
      <div className="border-t border-[#EAEDED] pt-4">
        <h3 className="font-bold text-[13px] text-[#0F1111] mb-2">Price Range (INR)</h3>
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-[#565959] mb-1.5 tabular-nums">
            <span>{formatINR(filters.minPrice)}</span>
            <span>Up to {formatINR(filters.maxPrice)}</span>
          </div>
          <input
            type="range"
            min={500}
            max={100000}
            step={500}
            value={filters.maxPrice}
            onChange={(e) =>
              updateFilters({ minPrice: 0, maxPrice: Number(e.target.value) })
            }
            aria-label="Maximum price filter"
            className="w-full accent-[#FF9900] cursor-pointer"
          />
        </div>
        <ul className="space-y-1">
          {PRICE_PRESETS.map((preset) => {
            const active =
              filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <li key={preset.label}>
                <button
                  type="button"
                  onClick={() =>
                    updateFilters({ minPrice: preset.min, maxPrice: preset.max })
                  }
                  className={`text-[13px] py-0.5 transition-colors cursor-pointer tabular-nums ${
                    active ? 'font-bold text-[#C7511F]' : 'text-[#0F1111] hover:text-[#C7511F]'
                  }`}
                >
                  {preset.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Customer Rating */}
      <div className="border-t border-[#EAEDED] pt-4">
        <h3 className="font-bold text-[13px] text-[#0F1111] mb-2">Customer Review</h3>
        <ul className="space-y-1.5">
          {RATING_OPTIONS.map((stars) => {
            const active = filters.minRating === stars;
            return (
              <li key={stars}>
                <button
                  type="button"
                  onClick={() =>
                    updateFilters({ minRating: active ? 0 : stars })
                  }
                  className={`flex items-center gap-1.5 text-[13px] py-0.5 cursor-pointer ${
                    active ? 'font-bold text-[#C7511F]' : 'text-[#0F1111] hover:text-[#C7511F]'
                  }`}
                >
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        size={14}
                        className={
                          i <= stars
                            ? 'text-[#DE7921] fill-[#FFA41C]'
                            : 'text-[#DE7921] fill-transparent'
                        }
                      />
                    ))}
                  </span>
                  <span>& Up</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Fast Delivery Toggle */}
      <div className="border-t border-[#EAEDED] pt-4">
        <h3 className="font-bold text-[13px] text-[#0F1111] mb-2">Delivery Speed</h3>
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#0F1111]">
            <Truck size={15} className="text-[#007185]" /> Fast Delivery (1–2 Days)
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={filters.fastDeliveryOnly}
            onClick={() =>
              updateFilters({ fastDeliveryOnly: !filters.fastDeliveryOnly })
            }
            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer shrink-0 ${
              filters.fastDeliveryOnly ? 'bg-[#007185]' : 'bg-[#D5D9D9]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                filters.fastDeliveryOnly ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </label>
      </div>

      {/* Brand Checkboxes */}
      <div className="border-t border-[#EAEDED] pt-4">
        <h3 className="font-bold text-[13px] text-[#0F1111] mb-2">Brand</h3>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {availableBrands.map((brand) => {
            const checked = filters.brands.includes(brand);
            return (
              <label
                key={brand}
                className="flex items-center gap-2 text-[13px] text-[#0F1111] hover:text-[#C7511F] cursor-pointer"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleBrand(brand)}
                  className={`w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#007185] border-[#007185] text-white'
                      : 'border-[#888C8C] bg-white'
                  }`}
                >
                  {checked && <Check size={12} strokeWidth={3} />}
                </button>
                <span>{brand}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );

  const headingLabel = filters.query
    ? `Results for "${filters.query}"`
    : filters.dealsOnly
    ? "Today's Deals"
    : filters.bestSellersOnly
    ? 'Best Sellers'
    : filters.category === 'All'
    ? 'All Products'
    : filters.category;

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-4 py-4">
      {/* Top Result Summary & Sort Bar */}
      <div className="bg-white border border-[#D5D9D9] rounded-sm px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-[#0F1111] min-w-0">
          <span className="font-display font-bold truncate">{headingLabel}</span>
          <span aria-hidden="true" className="text-[#D5D9D9]">·</span>
          <span className="text-[#565959] tabular-nums whitespace-nowrap">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'result' : 'results'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D5D9D9] rounded-md bg-[#F0F2F2] hover:bg-[#E3E6E6] text-[#0F1111] cursor-pointer"
          >
            <SlidersHorizontal size={14} /> Filters
          </button>

          <label className="flex items-center gap-2 text-xs text-[#565959]">
            <span className="hidden sm:inline whitespace-nowrap">Sort by:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => updateFilters({ sortBy: e.target.value as SortOption })}
              className="px-2.5 py-1.5 text-xs font-medium text-[#0F1111] bg-[#F0F2F2] hover:bg-[#E3E6E6] border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Avg. Customer Review</option>
            </select>
          </label>
        </div>
      </div>

      {/* Main Content Layout: Sidebar + Responsive Product Grid */}
      <div className="flex items-start gap-5">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-[#D5D9D9] rounded-sm p-4 sticky top-[116px]">
          {FilterPanel}
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#D5D9D9] rounded-sm p-10 text-center">
              <h2 className="font-display text-lg font-bold text-[#0F1111] mb-2">
                No matching products found
              </h2>
              <p className="text-sm text-[#565959] mb-5">
                Try adjusting your price range, brand selection, or clearing your filters to explore all Pi Wave items.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] font-semibold text-sm cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {filteredProducts.map((product) => {
                const discount = getDiscountPercent(product.price, product.mrp);
                return (
                  <article
                    key={product.id}
                    className="bg-white border border-[#E5E7EB] hover:border-[#C7CACA] hover:shadow-md transition-all duration-200 rounded-sm flex flex-col overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => navigateToProduct(product.id)}
                      className="aspect-square w-full bg-white p-2 sm:p-3 border-b border-[#F3F4F6] overflow-hidden cursor-pointer group"
                    >
                      <ProductVisual
                        product={product}
                        className="group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </button>

                    <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
                      <p className="text-[10px] sm:text-[11px] font-semibold text-[#565959] mb-1 truncate">
                        {product.brand}
                        <span aria-hidden="true" className="mx-1 text-[#D5D9D9]">·</span>
                        {product.category}
                      </p>

                      <button
                        type="button"
                        onClick={() => navigateToProduct(product.id)}
                        className="text-left text-[12px] sm:text-[13px] font-semibold text-[#0F1111] hover:text-[#C7511F] leading-snug line-clamp-2 mb-1.5 cursor-pointer"
                      >
                        {product.title}
                      </button>

                      <div className="mb-1.5 sm:mb-2">
                        <StarRating
                          rating={product.rating}
                          reviewCount={product.reviewCount}
                          size="xs"
                        />
                      </div>

                      <div className="mt-auto pt-1">
                        <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums">
                          <span className="text-[15px] sm:text-[18px] font-bold text-[#0F1111]">
                            {formatINR(product.price)}
                          </span>
                          {product.mrp > product.price && (
                            <>
                              <span className="text-[10px] sm:text-xs text-[#565959] line-through">
                                {formatINR(product.mrp)}
                              </span>
                              <span className="text-[10px] sm:text-xs font-bold text-[#CC0C39]">
                                ({discount}% off)
                              </span>
                            </>
                          )}
                        </div>

                        <p className="hidden sm:block text-xs text-[#565959] mt-1.5">
                          FREE delivery{' '}
                          <span className="font-semibold text-[#0F1111]">
                            {getDeliveryDateLabel(product.deliveryDays)}
                          </span>
                          {location.city ? ` to ${location.city}` : ''}
                        </p>

                        <button
                          type="button"
                          onClick={() => addToCart(product.id, 1)}
                          className="mt-2.5 w-full min-h-[40px] sm:min-h-[38px] py-1.5 px-2.5 sm:px-3 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ShoppingBag size={13} /> Add to Cart
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileFilterOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-80 max-w-[88vw] bg-white h-full overflow-y-auto shadow-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EAEDED]">
              <span className="font-display font-bold text-base text-[#0F1111]">
                Refine Results
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="p-1 text-[#565959] hover:text-[#0F1111]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1">{FilterPanel}</div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-5 w-full py-2.5 rounded-md bg-[#FF9900] text-[#131921] font-bold text-sm"
            >
              Show {filteredProducts.length} Results
            </button>
          </aside>
        </div>
      )}
    </main>
  );
};
