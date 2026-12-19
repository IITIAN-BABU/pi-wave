import React from 'react';
import {
  Bookmark,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getDeliveryDateLabel } from '../utils/format';
import { ProductVisual } from './ProductVisual';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    deliveryFee,
    freeDeliveryThreshold,
    getProductById,
    savedForLater,
    updateCartQty,
    removeFromCart,
    saveForLater,
    moveToCartFromSaved,
    removeFromSaved,
    navigateToProduct,
    navigateToListing,
    navigateToCheckout,
  } = useStore();

  const totalSavings = Math.max(0, cartMrpTotal - cartSubtotal);

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Cart Items + Saved for Later */}
        <div className="lg:col-span-9 space-y-5">
          <section className="bg-white border border-[#D5D9D9] rounded-sm p-4 sm:p-6">
            <div className="flex items-baseline justify-between border-b border-[#EAEDED] pb-3 mb-4">
              <h1 className="font-display text-2xl font-bold text-[#0F1111]">
                Shopping Cart
              </h1>
              <span className="hidden sm:inline text-xs text-[#565959]">Price</span>
            </div>

            {cart.length === 0 ? (
              <div className="py-12 text-center">
                <ShoppingCart size={44} className="mx-auto text-[#9CA3AF] mb-3" strokeWidth={1.5} />
                <h2 className="font-display text-lg font-bold text-[#0F1111] mb-1.5">
                  Your Pi Wave Cart is empty
                </h2>
                <p className="text-sm text-[#565959] mb-5">
                  Explore today's deals across electronics, mobiles, fashion, and home essentials.
                </p>
                <button
                  type="button"
                  onClick={() => navigateToListing({ dealsOnly: true })}
                  className="px-6 py-2.5 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] font-semibold text-sm cursor-pointer"
                >
                  Shop Today's Deals
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#EAEDED]">
                {cart.map((item) => {
                  const product = getProductById(item.productId);
                  if (!product) return null;
                  const colorObj = product.colors.find(
                    (c) => c.name === item.selectedColor
                  );
                  return (
                    <article
                      key={item.key}
                      className="py-5 first:pt-2 flex flex-col sm:flex-row gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => navigateToProduct(product.id)}
                        className="w-32 h-28 sm:w-40 sm:h-32 shrink-0 bg-[#F8F9FA] rounded-sm p-2 border border-[#EAEDED] cursor-pointer"
                      >
                        <ProductVisual
                          product={product}
                          variantHex={colorObj?.hex}
                          compact
                        />
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigateToProduct(product.id)}
                              className="text-left text-[15px] font-semibold text-[#0F1111] hover:text-[#C7511F] leading-snug line-clamp-2 cursor-pointer"
                            >
                              {product.title}
                            </button>
                            <p className="text-xs text-[#007600] font-medium mt-1">
                              In stock
                            </p>
                            <p className="text-xs text-[#565959] mt-1">
                              FREE delivery{' '}
                              <span className="font-semibold text-[#0F1111]">
                                {getDeliveryDateLabel(product.deliveryDays)}
                              </span>
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#565959] mt-1.5">
                              <span>
                                Colour:{' '}
                                <span className="font-semibold text-[#0F1111]">
                                  {item.selectedColor}
                                </span>
                              </span>
                              {item.selectedSize && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    Option:{' '}
                                    <span className="font-semibold text-[#0F1111]">
                                      {item.selectedSize}
                                    </span>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="sm:text-right shrink-0 tabular-nums">
                            <p className="text-lg font-bold text-[#0F1111]">
                              {formatINR(item.unitPrice * item.quantity)}
                            </p>
                            {item.quantity > 1 && (
                              <p className="text-[11px] text-[#565959]">
                                {formatINR(item.unitPrice)} each
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Controls */}
                        <div className="flex flex-wrap items-center gap-3 mt-4 pt-1">
                          <div className="inline-flex items-center border border-[#D5D9D9] rounded-full bg-[#F0F2F2]">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => updateCartQty(item.key, item.quantity - 1)}
                              className="w-8 h-8 flex items-center justify-center text-[#0F1111] hover:bg-[#E3E6E6] rounded-l-full cursor-pointer"
                            >
                              {item.quantity === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                            </button>
                            <span className="px-3 text-xs font-bold text-[#0F1111] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => updateCartQty(item.key, item.quantity + 1)}
                              className="w-8 h-8 flex items-center justify-center text-[#0F1111] hover:bg-[#E3E6E6] rounded-r-full cursor-pointer"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <span aria-hidden="true" className="text-[#D5D9D9]">|</span>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.key)}
                            className="text-xs font-medium text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                          >
                            Delete
                          </button>

                          <span aria-hidden="true" className="text-[#D5D9D9]">|</span>

                          <button
                            type="button"
                            onClick={() => saveForLater(item.key)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#007185] hover:text-[#C7511F] hover:underline cursor-pointer"
                          >
                            <Bookmark size={12} /> Save for later
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {cart.length > 0 && (
              <div className="border-t border-[#EAEDED] pt-4 text-right text-lg text-[#0F1111] tabular-nums">
                Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'}):{' '}
                <span className="font-bold">{formatINR(cartSubtotal)}</span>
              </div>
            )}
          </section>

          {/* Saved for Later */}
          <section className="bg-white border border-[#D5D9D9] rounded-sm p-4 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0F1111] mb-3">
              Saved for later ({savedForLater.length})
            </h2>
            {savedForLater.length === 0 ? (
              <p className="text-xs text-[#565959]">
                Items you save for later from your cart will appear here so you can easily move them back anytime.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {savedForLater.map((saved) => {
                  const prod = getProductById(saved.productId);
                  if (!prod) return null;
                  return (
                    <div
                      key={saved.key}
                      className="border border-[#E5E7EB] rounded-sm p-3 flex flex-col gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => navigateToProduct(prod.id)}
                        className="aspect-[4/3] bg-[#F8F9FA] p-2 rounded-sm overflow-hidden cursor-pointer"
                      >
                        <ProductVisual product={prod} compact />
                      </button>
                      <p className="text-xs font-semibold text-[#0F1111] line-clamp-2">
                        {prod.shortTitle}
                      </p>
                      <p className="text-sm font-bold text-[#0F1111] tabular-nums">
                        {formatINR(saved.unitPrice)}
                      </p>
                      <div className="mt-auto space-y-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => moveToCartFromSaved(saved.key)}
                          className="w-full py-1.5 px-3 rounded-md border border-[#D5D9D9] bg-white hover:bg-[#F7FAFA] text-xs font-semibold text-[#0F1111] cursor-pointer"
                        >
                          Move to cart
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromSaved(saved.key)}
                          className="w-full text-center text-[11px] text-[#007185] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Subtotal & Proceed to Buy Box */}
        <aside className="lg:col-span-3 lg:sticky lg:top-[116px]">
          <div className="bg-white border border-[#D5D9D9] rounded-sm p-5 space-y-4">
            {cartSubtotal >= freeDeliveryThreshold ? (
              <div className="flex items-start gap-2 text-xs text-[#007600] leading-snug">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>
                  Your order is eligible for <span className="font-bold">FREE Delivery</span>. Select this option at checkout.
                </span>
              </div>
            ) : cart.length > 0 ? (
              <p className="text-xs text-[#565959]">
                Add{' '}
                <span className="font-bold text-[#0F1111] tabular-nums">
                  {formatINR(freeDeliveryThreshold - cartSubtotal)}
                </span>{' '}
                more for FREE Delivery.
              </p>
            ) : null}

            <div className="space-y-1.5 text-sm tabular-nums">
              <p className="text-[#0F1111]">
                Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'}):{' '}
                <span className="font-bold text-lg">{formatINR(cartSubtotal)}</span>
              </p>
              {totalSavings > 0 && (
                <p className="text-xs text-[#007600] font-medium">
                  Total MRP savings: {formatINR(totalSavings)}
                </p>
              )}
              <p className="text-xs text-[#565959]">
                Delivery fee: {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
              </p>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={navigateToCheckout}
              className={`w-full py-2.5 px-4 rounded-full text-sm font-semibold transition-colors ${
                cart.length === 0
                  ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                  : 'bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-[#0F1111] cursor-pointer'
              }`}
            >
              Proceed to Buy
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
};
