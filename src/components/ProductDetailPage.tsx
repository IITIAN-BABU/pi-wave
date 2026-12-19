import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getDiscountPercent, getFullDeliveryDate } from '../utils/format';
import { ProductVisual } from './ProductVisual';
import { StarRating } from './StarRating';

interface ProductDetailPageProps {
  productId: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const {
    getProductWithReviews,
    allProducts,
    navigateToListing,
    navigateToProduct,
    addToCart,
    buyNow,
    addReview,
    location,
    user,
    setLocationModalOpen,
  } = useStore();

  const product = getProductWithReviews(productId);

  const [selectedColor, setSelectedColor] = useState(
    product?.colors[0]?.name ?? 'Standard'
  );
  const [selectedSize, setSelectedSize] = useState<string | undefined>(
    product?.sizes?.[0]
  );
  const [selectedAngleIdx, setSelectedAngleIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');

  useEffect(() => {
    if (!product) return;
    setSelectedColor(product.colors[0]?.name ?? 'Standard');
    setSelectedSize(product.sizes?.[0]);
    setSelectedAngleIdx(0);
    setQuantity(1);
    setZoomPos(null);
    setShowReviewForm(false);
  }, [productId, product?.id]);

  if (!product) {
    return (
      <main className="max-w-[1200px] mx-auto px-4 py-12 text-center bg-white mt-6 rounded-sm border border-[#D5D9D9]">
        <h1 className="font-display text-xl font-bold text-[#0F1111] mb-2">
          Product not found
        </h1>
        <button
          type="button"
          onClick={() => navigateToListing({})}
          className="mt-3 px-5 py-2 rounded-md bg-[#FFD814] font-semibold text-sm cursor-pointer"
        >
          Browse all products
        </button>
      </main>
    );
  }

  const activeColorObj =
    product.colors.find((c) => c.name === selectedColor) ?? product.colors[0];
  const currentPrice = product.price + (activeColorObj?.priceDelta ?? 0);
  const discount = getDiscountPercent(currentPrice, product.mrp);
  const activeAngle = product.galleryAngles[selectedAngleIdx] ?? product.galleryAngles[0];
  const relatedProducts = allProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTitle.trim() || !revBody.trim()) return;
    addReview(product.id, revRating, revTitle, revBody);
    setRevTitle('');
    setRevBody('');
    setRevRating(5);
    setShowReviewForm(false);
  };

  const scrollToReviews = () => {
    document.getElementById('pw-customer-reviews')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="bg-white min-h-screen">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-4">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-[#565959] mb-4">
          <button
            type="button"
            onClick={() => navigateToListing({ category: 'All' })}
            className="hover:text-[#C7511F] hover:underline cursor-pointer"
          >
            All Products
          </button>
          <ChevronRight size={13} />
          <button
            type="button"
            onClick={() => navigateToListing({ category: product.category })}
            className="hover:text-[#C7511F] hover:underline cursor-pointer"
          >
            {product.category}
          </button>
          <ChevronRight size={13} />
          <span className="text-[#0F1111] font-medium truncate max-w-[300px]">
            {product.shortTitle}
          </span>
        </nav>

        {/* 3-Column PDP Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT: Gallery with Thumbnail Previews & Hover Zoom */}
          <div className="lg:col-span-5 lg:sticky lg:top-[116px]">
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              {/* Thumbnails */}
              <div className="flex sm:flex-col gap-2 overflow-x-auto no-scrollbar sm:w-16 shrink-0">
                {product.galleryAngles.map((angle, idx) => (
                  <button
                    key={angle.label}
                    type="button"
                    onClick={() => setSelectedAngleIdx(idx)}
                    onMouseEnter={() => setSelectedAngleIdx(idx)}
                    aria-label={angle.label}
                    className={`w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-md border overflow-hidden p-1 bg-white transition-all cursor-pointer ${
                      idx === selectedAngleIdx
                        ? 'border-[#FF9900] ring-2 ring-[#FF9900]/30'
                        : 'border-[#D5D9D9] hover:border-[#007185]'
                    }`}
                  >
                    <ProductVisual
                      product={product}
                      variantHex={activeColorObj?.hex}
                      filterClass={angle.filterClass}
                      compact
                    />
                  </button>
                ))}
              </div>

              {/* Main Stage with Interactive Hover Zoom */}
              <div
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setZoomPos(null)}
                className="relative flex-1 w-full aspect-square max-h-[480px] bg-white border border-[#E5E7EB] rounded-md overflow-hidden cursor-crosshair flex items-center justify-center p-4"
              >
                <div
                  className="w-full h-full transition-transform duration-150"
                  style={
                    zoomPos
                      ? {
                          transform: 'scale(1.85)',
                          transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                        }
                      : undefined
                  }
                >
                  <ProductVisual
                    product={product}
                    variantHex={activeColorObj?.hex}
                    filterClass={activeAngle?.filterClass ?? ''}
                  />
                </div>
                {!zoomPos && (
                  <span className="hidden sm:block absolute bottom-2.5 right-3 text-[11px] text-[#565959] bg-white/90 px-2 py-0.5 rounded border border-[#E5E7EB]">
                    Hover to zoom
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* CENTER: Title, Ratings, Pricing, Offers, Variants & Highlights */}
          <div className="lg:col-span-4 space-y-4">
            <div className="border-b border-[#EAEDED] pb-3">
              <button
                type="button"
                onClick={() =>
                  navigateToListing({
                    category: product.category,
                    brands: [product.brand],
                  })
                }
                className="text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline mb-1 cursor-pointer"
              >
                Visit the {product.brand} Store
              </button>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F1111] leading-snug">
                {product.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <StarRating
                  rating={product.rating}
                  reviewCount={product.reviewCount}
                  size="sm"
                  showValue
                  onClick={scrollToReviews}
                />
                <span aria-hidden="true" className="text-[#D5D9D9]">|</span>
                <button
                  type="button"
                  onClick={scrollToReviews}
                  className="text-xs text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                >
                  Read reviews
                </button>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="border-b border-[#EAEDED] pb-4 space-y-1.5">
              <div className="flex items-baseline gap-2.5 tabular-nums">
                {discount > 0 && (
                  <span className="text-2xl font-normal text-[#CC0C39]">-{discount}%</span>
                )}
                <span className="text-3xl font-bold text-[#0F1111]">
                  {formatINR(currentPrice)}
                </span>
              </div>
              {product.mrp > currentPrice && (
                <p className="text-xs text-[#565959] tabular-nums">
                  M.R.P.: <span className="line-through">{formatINR(product.mrp)}</span>
                  <span className="ml-2">Inclusive of all taxes</span>
                </p>
              )}
              <p className="text-xs text-[#0F1111] tabular-nums">
                <span className="font-semibold">EMI</span> starts at{' '}
                <span className="font-semibold">{formatINR(product.emiMonthly)}/month</span>.
                No-Cost EMI available.
              </p>
            </div>

            {/* Bank Offers */}
            <div className="border-b border-[#EAEDED] pb-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#0F1111] mb-2">
                <Tag size={15} className="text-[#C7511F]" />
                <span>Offers & Bank Savings</span>
              </div>
              <div className="space-y-2">
                {product.bankOffers.map((offer, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-md border border-[#E5E7EB] bg-[#FAFAFA] text-xs text-[#0F1111] leading-relaxed"
                  >
                    {offer}
                  </div>
                ))}
              </div>
            </div>

            {/* Color Variant Selector */}
            {product.colors.length > 0 && (
              <div>
                <p className="text-xs text-[#565959] mb-2">
                  Colour: <span className="font-bold text-[#0F1111]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = color.name === selectedColor;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-[#FF9900] bg-[#FFF8EB] text-[#0F1111] ring-1 ring-[#FF9900]'
                            : 'border-[#D5D9D9] bg-white hover:border-[#007185] text-[#0F1111]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size / Storage Variant Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div>
                <p className="text-xs text-[#565959] mb-2">
                  {product.category === 'Mobiles'
                    ? 'Storage'
                    : product.category === 'Books'
                    ? 'Format'
                    : 'Size'}
                  :{' '}
                  <span className="font-bold text-[#0F1111]">{selectedSize}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => {
                    const active = size === selectedSize;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`px-3.5 py-1.5 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-[#FF9900] bg-[#FFF8EB] text-[#0F1111] ring-1 ring-[#FF9900]'
                            : 'border-[#D5D9D9] bg-white hover:border-[#007185] text-[#0F1111]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* About This Item */}
            <div className="border-t border-[#EAEDED] pt-4">
              <h2 className="font-display font-bold text-base text-[#0F1111] mb-2">
                About this item
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-[13px] text-[#0F1111] leading-relaxed">
                {product.highlights.map((bullet, i) => (
                  <li key={i}>{bullet}</li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] text-[#565959] leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Key Specs */}
            <div className="border-t border-[#EAEDED] pt-4">
              <h3 className="font-display font-bold text-sm text-[#0F1111] mb-2.5">
                Technical Specifications
              </h3>
              <dl className="divide-y divide-[#EAEDED] border border-[#E5E7EB] rounded-md overflow-hidden text-xs">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-5 bg-white">
                    <dt className="col-span-2 bg-[#F7F8F8] px-3 py-2 font-semibold text-[#565959]">
                      {k}
                    </dt>
                    <dd className="col-span-3 px-3 py-2 text-[#0F1111] tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* RIGHT: Sticky Buy Box */}
          <div className="lg:col-span-3 lg:sticky lg:top-[116px]">
            <div className="border border-[#D5D9D9] rounded-lg p-4 sm:p-5 bg-white shadow-sm space-y-3.5">
              <div className="text-2xl font-bold text-[#0F1111] tabular-nums">
                {formatINR(currentPrice)}
              </div>

              <div className="text-xs text-[#0F1111] space-y-1.5 leading-relaxed">
                <p>
                  <span className="text-[#007185] font-semibold">FREE delivery</span>{' '}
                  <span className="font-bold">{getFullDeliveryDate(product.deliveryDays)}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => setLocationModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[#007185] hover:text-[#C7511F] cursor-pointer tabular-nums"
                >
                  <MapPin size={14} />{' '}
                  {user.isSignedIn && location.city && location.pincode
                    ? `Deliver to ${location.city} - ${location.pincode}`
                    : user.isSignedIn
                    ? '+ Add Address'
                    : 'Select location'}
                </button>
              </div>

              <p className="text-base font-semibold text-[#007600]">
                {product.inStock ? 'In stock' : 'Currently unavailable'}
              </p>

              <div className="flex items-center gap-2.5 text-xs">
                <label htmlFor="pdp-qty" className="text-[#0F1111] font-medium">
                  Quantity:
                </label>
                <select
                  id="pdp-qty"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="px-2.5 py-1.5 border border-[#D5D9D9] rounded-md bg-[#F0F2F2] text-[#0F1111] font-medium focus:outline-none focus:ring-2 focus:ring-[#FF9900] cursor-pointer tabular-nums"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span className="text-[#565959] tabular-nums">
                  ({product.stockCount} available)
                </span>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    addToCart(product.id, quantity, selectedColor, selectedSize)
                  }
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-[#0F1111] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={() =>
                    buyNow(product.id, quantity, selectedColor, selectedSize)
                  }
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-[#FFA41C] hover:bg-[#FA8900] border border-[#FF8F00] text-[#0F1111] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Buy Now
                </button>
              </div>

              <div className="pt-2 border-t border-[#EAEDED] space-y-2 text-xs text-[#565959]">
                <div className="flex items-center gap-2">
                  <Lock size={14} className="text-[#007185] shrink-0" />
                  <span>Secure transaction · Encrypted checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck size={14} className="text-[#007185] shrink-0" />
                  <span>Fulfilled by Pi Wave Retail India</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw size={14} className="text-[#007185] shrink-0" />
                  <span>14-day easy replacement & return policy</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#007185] shrink-0" />
                  <span>Brand domestic warranty included</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Strip */}
        {relatedProducts.length > 0 && (
          <section className="mt-12 pt-8 border-t border-[#EAEDED]">
            <h2 className="font-display text-lg font-bold text-[#0F1111] mb-4">
              More in {product.category}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => navigateToProduct(rel.id)}
                  className="text-left border border-[#E5E7EB] hover:border-[#C7CACA] rounded-sm p-3 bg-white transition-all hover:shadow-sm cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-[#F8F9FA] p-2 mb-2 rounded-sm overflow-hidden">
                    <ProductVisual product={rel} compact />
                  </div>
                  <p className="text-xs font-semibold text-[#0F1111] line-clamp-2 mb-1">
                    {rel.shortTitle}
                  </p>
                  <StarRating rating={rel.rating} size="xs" />
                  <p className="text-sm font-bold text-[#0F1111] mt-1 tabular-nums">
                    {formatINR(rel.price)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Customer Reviews Section */}
        <section
          id="pw-customer-reviews"
          className="mt-12 pt-8 border-t border-[#EAEDED] grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          {/* Left: Rating Breakdown Bars */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0F1111]">
              Customer reviews
            </h2>
            <div className="flex items-center gap-2">
              <StarRating rating={product.rating} size="md" showValue />
              <span className="text-sm text-[#565959]">out of 5</span>
            </div>
            <p className="text-xs text-[#565959] tabular-nums">
              {product.reviewCount.toLocaleString('en-IN')} global ratings
            </p>

            <div className="space-y-2.5 pt-1">
              {[5, 4, 3, 2, 1].map((star, idx) => {
                const pct = product.ratingBreakdown[idx];
                return (
                  <div key={star} className="flex items-center gap-3 text-xs tabular-nums">
                    <span className="w-11 text-[#007185] font-medium whitespace-nowrap">
                      {star} star
                    </span>
                    <div className="flex-1 h-4 bg-[#F0F2F2] border border-[#D5D9D9] rounded-[3px] overflow-hidden">
                      <div
                        className="h-full bg-[#FFA41C]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-[#007185]">{pct}%</span>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#EAEDED]">
              <h3 className="font-display font-bold text-sm text-[#0F1111] mb-1">
                Review this product
              </h3>
              <p className="text-xs text-[#565959] mb-3">
                Share your experience with other Pi Wave shoppers in India.
              </p>
              <button
                type="button"
                onClick={() => setShowReviewForm((prev) => !prev)}
                className="w-full py-2 px-4 rounded-md border border-[#D5D9D9] hover:bg-[#F7FAFA] text-xs font-semibold text-[#0F1111] transition-colors cursor-pointer"
              >
                {showReviewForm ? 'Cancel review' : 'Write a customer review'}
              </button>
            </div>
          </div>

          {/* Right: Review Form & List */}
          <div className="lg:col-span-8 space-y-5">
            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="border border-[#D5D9D9] rounded-md p-5 bg-[#F8F9FA] space-y-3.5 animate-pw-fade-in"
              >
                <h3 className="font-display font-bold text-base text-[#0F1111]">
                  Write a review
                </h3>
                <div>
                  <span className="block text-xs font-semibold text-[#0F1111] mb-1.5">
                    Overall rating
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRevRating(s)}
                        className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
                          s <= revRating
                            ? 'bg-[#FFF3CD] border-[#FF9900] text-[#0F1111]'
                            : 'bg-white border-[#D5D9D9] text-[#565959]'
                        }`}
                      >
                        {s} ★
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="rev-title" className="block text-xs font-semibold text-[#0F1111] mb-1">
                    Add a headline
                  </label>
                  <input
                    id="rev-title"
                    type="text"
                    required
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="What's most important to know?"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label htmlFor="rev-body" className="block text-xs font-semibold text-[#0F1111] mb-1">
                    Add your written review
                  </label>
                  <textarea
                    id="rev-body"
                    rows={3}
                    required
                    value={revBody}
                    onChange={(e) => setRevBody(e.target.value)}
                    placeholder="How did the build quality, delivery, and performance feel?"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D5D9D9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-semibold text-[#0F1111] cursor-pointer"
                >
                  Submit Review
                </button>
              </form>
            )}

            <h3 className="font-display font-bold text-base text-[#0F1111]">
              Top reviews from India
            </h3>

            {product.reviews.length === 0 ? (
              <div className="border border-[#EAEDED] rounded-md p-6 text-sm text-[#565959]">
                No written reviews yet for this product. Be the first to share your thoughts!
              </div>
            ) : (
              <div className="space-y-5">
                {product.reviews.map((rev) => (
                  <article key={rev.id} className="pb-5 border-b border-[#EAEDED]">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span className="w-7 h-7 rounded-full bg-[#232F3E] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {rev.author.slice(0, 1)}
                      </span>
                      <span className="text-xs font-semibold text-[#0F1111]">
                        {rev.author}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <StarRating rating={rev.rating} size="xs" />
                      <h4 className="text-sm font-bold text-[#0F1111]">{rev.title}</h4>
                    </div>
                    <p className="text-xs text-[#565959] mb-2 flex items-center flex-wrap gap-1.5">
                      <span>Reviewed in {rev.city} on {rev.date}</span>
                      {rev.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#C45500] font-semibold">
                            <CheckCircle2 size={12} /> Verified Purchase
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-[13px] text-[#0F1111] leading-relaxed">
                      {rev.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};
