export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return '₹' + rounded.toLocaleString('en-IN');
}

export function getDiscountPercent(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function getDeliveryDateLabel(daysFromNow: number): string {
  const target = new Date();
  target.setDate(target.getDate() + daysFromNow);
  if (daysFromNow === 1) {
    return 'Tomorrow';
  }
  return target.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function getFullDeliveryDate(daysFromNow: number): string {
  const target = new Date();
  target.setDate(target.getDate() + daysFromNow);
  return target.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function generateOrderId(): string {
  const a = 402 + Math.floor(Math.random() * 90);
  const b = 1000000 + Math.floor(Math.random() * 8999999);
  const c = 1000000 + Math.floor(Math.random() * 8999999);
  return `${a}-${b}-${c}`;
}

export function buildCartKey(productId: string, color: string, size?: string): string {
  return `${productId}::${color}::${size ?? 'default'}`;
}
