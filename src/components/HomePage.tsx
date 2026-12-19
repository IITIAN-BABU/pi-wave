import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { QUAD_CARDS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { formatINR, getDiscountPercent } from '../utils/format';
import { ProductVisual } from './ProductVisual';
import { StarRating } from './StarRating';

interface ProductCarouselProps {
  title: string;
  subtitle?: string;
  products: Product[];
  onSeeAll: () => void;
  showDealTag?: boolean;
}

const ProductCarousel: React.FC<ProductCarouselProps> = ({
  title,
  subtitle,
  products,
  onSeeAll,
  showDealTag = false,
}) => {
  const { navigateToProduct, addToCart } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 680, behavior: 'smooth' });
  };

  return (
    <section className="bg-white border border-[#E5E7EB] shadow-sm p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F1111] truncate">
            {title}
          </h2>
          {subtitle && (
            <span className="hidden sm:inline text-xs text-[#565959] whitespace-nowrap">
              {subtitle}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onSeeAll}
          className="text-xs sm:text-sm font-medium text-[#007185] hover:text-[#C7511F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          See all deals
        </button>
      </div>

      <div className="relative group/carousel">
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label={`Scroll ${title} left`}
          className="hidden sm:flex items-center justify-center w-10 h-20 bg-white/95 hover:bg-white border border-[#D5D9D9] shadow-md rounded-r-md absolute left-0 top-1/2 -translate-y-1/2 z-10 opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <ChevronLeft size={22} className="text-[#0F1111]" />
        </button>

        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto no-scrollbar pw-carousel-scroll pb-2"
        >
          {products.map((product) => {
            const discount = getDiscountPercent(product.price, product.mrp);
            return (
              <article
                key={product.id}
                className="w-[164px] sm:w-[215px] lg:w-[235px] shrink-0 flex flex-col border border-[#EAEDED] hover:border-[#D5D9D9] hover:shadow-md transition-all duration-200 bg-white rounded-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => navigateToProduct(product.id)}
                  className="aspect-square w-full bg-white p-2 sm:p-3 border-b border-[#F3F4F6] overflow-hidden cursor-pointer group/img"
                >
                  <ProductVisual
                    product={product}
                    className="group-hover/img:scale-[1.03] transition-transform duration-200"
                    compact
                  />
                </button>
                <div className="p-2.5 sm:p-3 flex flex-col flex-1 gap-1.5">
                  {showDealTag && discount > 0 && (
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold">
                      <span className="text-[#CC0C39] tabular-nums">{discount}% off</span>
                      <span aria-hidden="true" className="text-[#D5D9D9]">·</span>
                      <span className="text-[#565959] font-medium truncate">Limited time</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => navigateToProduct(product.id)}
                    className="text-left text-[12px] sm:text-[13px] font-semibold text-[#0F1111] hover:text-[#C7511F] line-clamp-2 leading-snug cursor-pointer"
                  >
                    {product.shortTitle}
                  </button>
                  <StarRating rating={product.rating} reviewCount={product.reviewCount} size="xs" />
                  <div className="flex items-baseline flex-wrap gap-x-1.5 mt-auto pt-1 tabular-nums">
                    <span className="text-[14px] sm:text-[16px] font-bold text-[#0F1111]">
                      {formatINR(product.price)}
                    </span>
                    {product.mrp > product.price && (
                      <span className="text-[10px] sm:text-[11px] text-[#565959] line-through">
                        {formatINR(product.mrp)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => addToCart(product.id, 1)}
                    className="mt-1.5 w-full min-h-[40px] sm:min-h-[36px] py-1.5 px-2.5 sm:px-3 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShoppingBag size={13} /> Add to Cart
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label={`Scroll ${title} right`}
          className="hidden sm:flex items-center justify-center w-10 h-20 bg-white/95 hover:bg-white border border-[#D5D9D9] shadow-md rounded-l-md absolute right-0 top-1/2 -translate-y-1/2 z-10 opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <ChevronRight size={22} className="text-[#0F1111]" />
        </button>
      </div>
    </section>
  );
};

export const HomePage: React.FC = () => {
  const { allProducts, heroSlides, storeSettings, navigateToListing, navigateToProduct } =
    useStore();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setPaused] = useState(false);

  const slideCount = heroSlides.length;
  const safeIndex = slideCount > 0 ? activeSlide % slideCount : 0;

  useEffect(() => {
    if (isPaused || slideCount <= 1) return;
    const intervalMs = Math.max(2000, (storeSettings.bannerAutoSlideSeconds || 5.5) * 1000);
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slideCount);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPaused, slideCount, storeSettings.bannerAutoSlideSeconds]);

  const todaysDeals = allProducts.filter((p) => p.isTodaysDeal);
  const electronicsBest = allProducts.filter(
    (p) => p.category === 'Electronics' || p.category === 'Mobiles'
  );
  const trendingNearYou = allProducts.filter((p) => p.isTrending);

  const slide = slideCount > 0 ? heroSlides[safeIndex] : undefined;

  return (
    <main className="max-w-[1440px] mx-auto px-0 sm:px-4 pb-6">
      {/* Full-Width Auto-Sliding Hero Banner Carousel */}
      {slide && (
        <section
          className="relative w-full aspect-[16/9] min-h-[260px] max-h-[340px] sm:max-h-[420px] md:aspect-[16/9] md:max-h-[500px] lg:max-h-[520px] overflow-hidden bg-[#131921]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          aria-label="Featured promotions"
        >
          {heroSlides.map((s, idx) => {
            const mobileSrc = s.mobileImageUrl?.trim() || s.imageUrl;
            return (
              <div
                key={s.id}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  idx === safeIndex ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
                }`}
              >
                {/* Desktop Banner Image (>= 768px) */}
                <img
                  src={s.imageUrl}
                  alt={s.headline}
                  referrerPolicy="no-referrer"
                  className="hidden md:block w-full h-full object-cover object-center"
                />
                {/* Mobile Banner Image (< 768px, gracefully falls back to desktop image) */}
                <img
                  src={mobileSrc}
                  alt={s.headline}
                  referrerPolicy="no-referrer"
                  className="block md:hidden w-full h-full object-cover object-center"
                />
                {/* Measured contrast scrim so white typography always has crisp contrast */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: s.hasLeftMask
                      ? 'linear-gradient(90deg, rgba(19,25,33,0.94) 0%, rgba(19,25,33,0.82) 48%, rgba(19,25,33,0.34) 76%, rgba(19,25,33,0.12) 100%)'
                      : 'linear-gradient(90deg, rgba(19,25,33,0.88) 0%, rgba(19,25,33,0.58) 50%, rgba(19,25,33,0.1) 100%)',
                  }}
                />
              </div>
            );
          })}

          {/* Bottom fade into #EAEDED canvas (desktop overlap blend) */}
          <div
            className="hidden md:block absolute inset-x-0 bottom-0 h-36 z-10 pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(234,237,237,0) 0%, rgba(234,237,237,0.72) 68%, rgba(234,237,237,1) 100%)',
            }}
          />

          {/* Hero Copy Overlay */}
          <div className="relative z-10 h-full flex items-center py-6 md:pb-24 lg:pb-28 px-11 sm:px-14 lg:px-16 max-w-2xl">
            <div key={slide.id} className="animate-pw-fade-in">
              {slide.eyebrow && (
                <p className="text-[11px] sm:text-[13px] font-semibold text-[#F3A847] tracking-wide mb-1.5 sm:mb-2">
                  {slide.eyebrow}
                </p>
              )}
              <h1 className="font-display text-xl sm:text-3xl lg:text-[42px] font-bold text-white leading-[1.14] [text-wrap:balance] mb-2 sm:mb-3 line-clamp-2 sm:line-clamp-none">
                {slide.headline}
              </h1>
              {slide.subcopy && (
                <p className="hidden sm:block text-xs sm:text-[15px] text-white/85 leading-relaxed max-w-lg mb-5">
                  {slide.subcopy}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    navigateToListing({
                      category: slide.categoryTarget,
                      dealsOnly: Boolean(slide.dealsOnly),
                    })
                  }
                  className="min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 py-2 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-[#131921] font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  {slide.ctaLabel}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToListing({ dealsOnly: true })}
                  className="hidden sm:inline-flex items-center min-h-[44px] px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  View Today&apos;s Deals
                </button>
              </div>
            </div>
          </div>

          {slideCount > 1 && (
            <>
              {/* Left / Right Hero Controls */}
              <button
                type="button"
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + slideCount) % slideCount)
                }
                aria-label="Previous banner"
                className="absolute left-1.5 sm:left-3 top-1/2 md:top-[38%] -translate-y-1/2 z-20 p-1.5 sm:p-2.5 rounded-md bg-black/30 hover:bg-black/50 text-white transition-colors cursor-pointer"
              >
                <ChevronLeft size={20} className="sm:w-6 sm:h-6" />
              </button>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev + 1) % slideCount)}
                aria-label="Next banner"
                className="absolute right-1.5 sm:right-3 top-1/2 md:top-[38%] -translate-y-1/2 z-20 p-1.5 sm:p-2.5 rounded-md bg-black/30 hover:bg-black/50 text-white transition-colors cursor-pointer"
              >
                <ChevronRight size={20} className="sm:w-6 sm:h-6" />
              </button>

              {/* Slide Indicators */}
              <div className="absolute right-4 sm:right-6 bottom-3 md:bottom-28 lg:bottom-36 z-20 flex items-center gap-1.5 sm:gap-2">
                {heroSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Show banner ${idx + 1}: ${s.eyebrow}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex ? 'w-6 sm:w-7 bg-[#FF9900]' : 'w-2 sm:w-2.5 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* 4-Column Category Quad-Cards (cleanly spaced on mobile, overlapping hero on desktop) */}
      <section className="relative z-20 mt-3 sm:mt-4 md:-mt-20 lg:-mt-28 px-3 sm:px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {QUAD_CARDS.map((card) => (
          <div
            key={card.id}
            className="bg-white border border-[#E5E7EB] shadow-sm p-4 sm:p-5 flex flex-col justify-between"
          >
            <div>
              <h2 className="font-display text-[17px] sm:text-[18px] font-bold text-[#0F1111] leading-snug mb-3.5">
                {card.title}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {card.items.map((item) => {
                  const prod = allProducts.find((p) => p.id === item.productId);
                  if (!prod) return null;
                  return (
                    <button
                      key={item.productId}
                      type="button"
                      onClick={() => navigateToProduct(prod.id)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="aspect-[16/10] w-full bg-[#F7F8F8] overflow-hidden rounded-[2px] p-1">
                        <ProductVisual
                          product={prod}
                          className="group-hover:scale-[1.04] transition-transform duration-200"
                          compact
                        />
                      </div>
                      <span className="block mt-1.5 text-[12px] text-[#0F1111] group-hover:text-[#C7511F] leading-tight line-clamp-1">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                navigateToListing({
                  category: card.targetCategory,
                  dealsOnly: Boolean(card.dealsOnly),
                })
              }
              className="mt-4 text-left text-[13px] font-medium text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
            >
              {card.ctaLabel}
            </button>
          </div>
        ))}
      </section>

      {/* Horizontal Scrollable Product Carousels */}
      <div className="mt-5 px-3 sm:px-4 space-y-5">
        <ProductCarousel
          title="Today's Deals"
          subtitle="Limited-time savings in INR"
          products={todaysDeals}
          onSeeAll={() => navigateToListing({ dealsOnly: true })}
          showDealTag
        />

        <ProductCarousel
          title="Best Sellers in Electronics"
          subtitle="Top-rated audio, wearables & computing"
          products={electronicsBest}
          onSeeAll={() => navigateToListing({ category: 'Electronics', bestSellersOnly: true })}
        />

        <ProductCarousel
          title="Trending near you"
          subtitle="Popular picks across India this week"
          products={trendingNearYou}
          onSeeAll={() => navigateToListing({})}
        />
      </div>
    </main>
  );
};
