import React, { useMemo, useState } from 'react';
import {
  Database,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { PRODUCTS } from '../../data/catalog';
import { stripUndefined } from '../../data/defaults';
import { useStore } from '../../context/StoreContext';
import type { ColorVariant, Product } from '../../types';
import { formatINR } from '../../utils/format';
import { ProductVisual } from '../ProductVisual';

interface ProductFormState {
  id: string;
  title: string;
  shortTitle: string;
  brand: string;
  category: string;
  price: string;
  mrp: string;
  imageUrl: string;
  description: string;
  highlightsText: string;
  stockCount: string;
  inStock: boolean;
  isTodaysDeal: boolean;
  isBestSeller: boolean;
  fastDelivery: boolean;
  colorsText: string;
  sizesText: string;
}

const EMPTY_FORM: ProductFormState = {
  id: '',
  title: '',
  shortTitle: '',
  brand: '',
  category: 'Electronics',
  price: '',
  mrp: '',
  imageUrl: '',
  description: '',
  highlightsText: '',
  stockCount: '20',
  inStock: true,
  isTodaysDeal: false,
  isBestSeller: false,
  fastDelivery: true,
  colorsText: 'Midnight Black:#1F2937',
  sizesText: '',
};

function parseColors(input: string): ColorVariant[] {
  const lines = input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (lines.length === 0) return [{ name: 'Standard', hex: '#232F3E', priceDelta: 0 }];
  return lines.map((part) => {
    const [rawName, rawHex] = part.split(':').map((s) => s.trim());
    return {
      name: rawName || 'Standard',
      hex: rawHex && /^#[0-9a-fA-F]{3,6}$/.test(rawHex) ? rawHex : '#232F3E',
      priceDelta: 0,
    };
  });
}

export const AdminProducts: React.FC = () => {
  const { allProducts, hasCloudProducts, categoryNames, showToast } = useStore();
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const editableCategories = useMemo(
    () => categoryNames.filter((c) => c !== 'All'),
    [categoryNames]
  );

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.shortTitle} ${p.brand} ${p.category} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allProducts, searchText, categoryFilter]);

  const openAdd = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      category: editableCategories[0] || 'Electronics',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setForm({
      id: p.id,
      title: p.title,
      shortTitle: p.shortTitle,
      brand: p.brand,
      category: p.category,
      price: String(p.price),
      mrp: String(p.mrp),
      imageUrl: p.imageUrl || '',
      description: p.description,
      highlightsText: p.highlights.join('\n'),
      stockCount: String(p.stockCount),
      inStock: p.inStock,
      isTodaysDeal: Boolean(p.isTodaysDeal),
      isBestSeller: Boolean(p.isBestSeller),
      fastDelivery: p.fastDelivery,
      colorsText: p.colors.map((c) => `${c.name}:${c.hex}`).join(', '),
      sizesText: (p.sizes || []).join(', '),
    });
    setModalOpen(true);
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      for (const p of PRODUCTS) {
        await setDoc(doc(db, 'products', p.id), stripUndefined(p));
      }
      showToast(`Imported ${PRODUCTS.length} default products to Firestore`);
    } catch (err) {
      console.error('Seed products failed:', err);
      showToast('Failed to seed products. Check Firestore permissions.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.price);
    const mrp = Number(form.mrp || form.price);
    if (!form.title.trim() || Number.isNaN(price) || price <= 0) {
      showToast('Please enter a valid product title and price.');
      return;
    }

    setSaving(true);
    try {
      const id = editingProduct?.id || `pw-${Date.now()}`;
      const highlights = form.highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const sizes = form.sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const docData: Product = {
        id,
        sku: editingProduct?.sku || `PW-${id.slice(-4).toUpperCase()}`,
        title: form.title.trim(),
        shortTitle: form.shortTitle.trim() || form.title.trim().slice(0, 36),
        brand: form.brand.trim() || 'Pi Wave',
        category: form.category || 'Electronics',
        price,
        mrp: Math.max(price, Number.isNaN(mrp) ? price : mrp),
        rating: editingProduct?.rating ?? 4.6,
        reviewCount: editingProduct?.reviewCount ?? 0,
        ratingBreakdown: editingProduct?.ratingBreakdown ?? [75, 15, 6, 2, 2],
        inStock: form.inStock,
        stockCount: Math.max(0, Number(form.stockCount) || 0),
        fastDelivery: form.fastDelivery,
        deliveryDays: form.fastDelivery ? 1 : 3,
        badge: form.isBestSeller ? 'Best Seller' : form.isTodaysDeal ? 'Limited Deal' : undefined,
        visualKind: form.imageUrl.trim()
          ? 'photo'
          : editingProduct?.visualKind || 'photo',
        imageUrl: form.imageUrl.trim(),
        galleryAngles:
          editingProduct?.galleryAngles && editingProduct.galleryAngles.length > 0
            ? editingProduct.galleryAngles
            : [{ label: 'Front View', filterClass: '' }],
        colors: parseColors(form.colorsText),
        sizes: sizes.length > 0 ? sizes : undefined,
        highlights: highlights.length > 0 ? highlights : [form.description.trim() || 'Quality assured by Pi Wave.'],
        description: form.description.trim(),
        specs: editingProduct?.specs ?? { Brand: form.brand.trim() || 'Pi Wave' },
        bankOffers: editingProduct?.bankOffers ?? ['10% Instant Discount on HDFC & ICICI Bank Cards.'],
        emiMonthly: Math.max(1, Math.round(price / 12)),
        reviews: editingProduct?.reviews ?? [],
        isTodaysDeal: form.isTodaysDeal,
        isBestSeller: form.isBestSeller,
        isTrending: editingProduct?.isTrending ?? form.isTodaysDeal,
        bookMeta: editingProduct?.bookMeta,
      };

      await setDoc(doc(db, 'products', id), stripUndefined(docData), { merge: true });
      showToast(editingProduct ? 'Product updated in Firestore' : 'New product published');
      setModalOpen(false);
    } catch (err) {
      console.error('Save product failed:', err);
      showToast('Could not save product. Check Firestore permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStock = async (p: Product) => {
    try {
      await setDoc(
        doc(db, 'products', p.id),
        stripUndefined({ ...p, inStock: !p.inStock }),
        { merge: true }
      );
      showToast(`${p.shortTitle} marked ${!p.inStock ? 'In Stock' : 'Out of Stock'}`);
    } catch (err) {
      console.error('Toggle stock failed:', err);
      showToast('Could not update stock status.');
    }
  };

  const handleDelete = async (p: Product) => {
    try {
      await deleteDoc(doc(db, 'products', p.id));
      showToast(`Deleted "${p.shortTitle}"`);
    } catch (err) {
      console.error('Delete product failed:', err);
      showToast('Could not delete product.');
    }
  };

  return (
    <div className="space-y-5 animate-pw-fade-in">
      {/* Toolbar */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
            />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search products by title, brand, SKU..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md text-[#0F1111] focus:outline-none focus:ring-2 focus:ring-[#FF9900] cursor-pointer"
          >
            {categoryNames.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!hasCloudProducts && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => {
                void handleSeedCatalog();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-semibold text-[#131921] cursor-pointer disabled:opacity-60"
            >
              {seeding ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
              Import Default Catalog
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-xs font-bold text-[#131921] cursor-pointer"
          >
            <Plus size={15} /> Add Product
          </button>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">MRP</th>
                <th className="px-4 py-3 font-semibold">Stock</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <div className="w-11 h-11 rounded border border-[#E2E8F0] bg-white overflow-hidden p-0.5 shrink-0">
                        <ProductVisual product={p} compact />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#131921] truncate max-w-[280px]">
                          {p.shortTitle}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {p.brand}
                          {p.isTodaysDeal ? ' · Deal' : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#334155] whitespace-nowrap">
                    {p.category}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#131921] tabular-nums whitespace-nowrap">
                    {formatINR(p.price)}
                  </td>
                  <td className="px-4 py-3 text-[#64748B] line-through tabular-nums whitespace-nowrap">
                    {formatINR(p.mrp)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        void handleToggleStock(p);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                        p.inStock
                          ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] hover:bg-[#D1FAE5]'
                          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] hover:bg-[#FEE2E2]'
                      }`}
                    >
                      {p.inStock ? `In Stock (${p.stockCount})` : 'Out of Stock'}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.shortTitle}`}
                        className="p-1.5 rounded hover:bg-[#E2E8F0] text-[#334155] cursor-pointer"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleDelete(p);
                        }}
                        aria-label={`Delete ${p.shortTitle}`}
                        className="p-1.5 rounded hover:bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-[#64748B]">
                    No products match your search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl flex flex-col animate-pw-fade-in">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#131921]">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="flex-1 overflow-y-auto p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-[#131921] mb-1">Full Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Short Title</label>
                  <input
                    type="text"
                    value={form.shortTitle}
                    onChange={(e) => setForm({ ...form, shortTitle: e.target.value })}
                    placeholder="Shown on cards"
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Brand</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  >
                    {editableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#131921] mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#131921] mb-1">
                  Image URL (with live preview)
                </label>
                <div className="flex gap-3 items-start">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://... or /src/assets/images/..."
                    className="flex-1 px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                  <div className="w-16 h-12 rounded border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden flex items-center justify-center shrink-0">
                    {form.imageUrl.trim() ? (
                      <img
                        src={form.imageUrl.trim()}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-[#94A3B8]">Preview</span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#131921] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#131921] mb-1">
                  Bullet Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.highlightsText}
                  onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                  placeholder="Feature 1&#10;Feature 2&#10;Feature 3"
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">
                    Colors (Name:#hex, comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.colorsText}
                    onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                    placeholder="Obsidian:#1F2937, Sand:#CFC5B8"
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#131921] mb-1">
                    Sizes / Storage (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.sizesText}
                    onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                    placeholder="S, M, L, XL or 128 GB, 256 GB"
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center pt-1">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Stock Count</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stockCount}
                    onChange={(e) => setForm({ ...form, stockCount: e.target.value })}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div className="space-y-2 pt-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                      className="accent-[#FF9900]"
                    />
                    <span className="font-semibold text-[#131921]">In Stock</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.fastDelivery}
                      onChange={(e) => setForm({ ...form, fastDelivery: e.target.checked })}
                      className="accent-[#FF9900]"
                    />
                    <span className="font-semibold text-[#131921]">Fast Delivery</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-2 border-t border-[#E2E8F0]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isTodaysDeal}
                    onChange={(e) => setForm({ ...form, isTodaysDeal: e.target.checked })}
                    className="accent-[#FF9900]"
                  />
                  <span className="font-semibold text-[#131921]">Featured / Today's Deal</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                    className="accent-[#FF9900]"
                  />
                  <span className="font-semibold text-[#131921]">Best Seller</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F1111] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-md bg-[#FF9900] hover:bg-[#F3A847] disabled:opacity-60 text-xs font-bold text-[#131921] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  {editingProduct ? 'Save Changes' : 'Publish Product'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
};
