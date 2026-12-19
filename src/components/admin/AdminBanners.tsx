import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { DEFAULT_BANNER_DOCS, stripUndefined } from '../../data/defaults';
import { useStore } from '../../context/StoreContext';
import type { HeroSlide } from '../../types';

export const AdminBanners: React.FC = () => {
  const { allBanners, hasCloudBanners, categoryNames, storeSettings, showToast } =
    useStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HeroSlide | null>(null);
  const [eyebrow, setEyebrow] = useState('');
  const [headline, setHeadline] = useState('');
  const [subcopy, setSubcopy] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Shop Now');
  const [imageUrl, setImageUrl] = useState('');
  const [mobileImageUrl, setMobileImageUrl] = useState('');
  const [categoryTarget, setCategoryTarget] = useState('All');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [slideSeconds, setSlideSeconds] = useState(
    String(storeSettings.bannerAutoSlideSeconds || 5.5)
  );

  const ensureSeeded = async (): Promise<HeroSlide[]> => {
    if (hasCloudBanners) return allBanners;
    for (const b of DEFAULT_BANNER_DOCS) {
      await setDoc(doc(db, 'banners', b.id), stripUndefined(b));
    }
    return DEFAULT_BANNER_DOCS;
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      for (const b of DEFAULT_BANNER_DOCS) {
        await setDoc(doc(db, 'banners', b.id), stripUndefined(b));
      }
      showToast('Imported default hero banners to Firestore');
    } catch (err) {
      console.error(err);
      showToast('Could not import banners.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveDuration = async () => {
    const val = Math.max(2, Math.min(20, Number(slideSeconds) || 5.5));
    try {
      await setDoc(
        doc(db, 'settings', 'store'),
        stripUndefined({ ...storeSettings, bannerAutoSlideSeconds: val }),
        { merge: true }
      );
      setSlideSeconds(String(val));
      showToast(`Auto-slide duration set to ${val}s`);
    } catch (err) {
      console.error(err);
      showToast('Could not update auto-slide duration.');
    }
  };

  const openAdd = () => {
    setEditing(null);
    setEyebrow('');
    setHeadline('');
    setSubcopy('');
    setCtaLabel('Shop Now');
    setImageUrl('');
    setMobileImageUrl('');
    setCategoryTarget('All');
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (b: HeroSlide) => {
    setEditing(b);
    setEyebrow(b.eyebrow);
    setHeadline(b.headline);
    setSubcopy(b.subcopy);
    setCtaLabel(b.ctaLabel);
    setImageUrl(b.imageUrl);
    setMobileImageUrl(b.mobileImageUrl || '');
    setCategoryTarget(b.categoryTarget || 'All');
    setActive(b.active !== false);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !imageUrl.trim()) {
      showToast('Please enter a headline and desktop image URL.');
      return;
    }
    setSaving(true);
    try {
      const current = await ensureSeeded();
      const id = editing?.id || `banner-${Date.now()}`;
      const payload: HeroSlide = {
        id,
        eyebrow: eyebrow.trim(),
        headline: headline.trim(),
        subcopy: subcopy.trim(),
        ctaLabel: ctaLabel.trim() || 'Shop Now',
        imageUrl: imageUrl.trim(),
        mobileImageUrl: mobileImageUrl.trim(),
        categoryTarget,
        hasLeftMask: true,
        active,
        order: editing?.order ?? current.length,
      };
      await setDoc(doc(db, 'banners', id), stripUndefined(payload), { merge: true });
      showToast(editing ? 'Banner updated' : 'Banner added');
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Could not save banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (b: HeroSlide) => {
    try {
      await ensureSeeded();
      await setDoc(
        doc(db, 'banners', b.id),
        stripUndefined({ ...b, active: b.active === false }),
        { merge: true }
      );
      showToast(`Banner ${b.active === false ? 'activated' : 'paused'}`);
    } catch (err) {
      console.error(err);
      showToast('Could not update banner status.');
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= allBanners.length) return;
    try {
      const list = [...(await ensureSeeded())];
      const tmp = list[index];
      list[index] = list[target];
      list[target] = tmp;
      await Promise.all(
        list.map((b, idx) =>
          setDoc(
            doc(db, 'banners', b.id),
            stripUndefined({ ...b, order: idx }),
            { merge: true }
          )
        )
      );
      showToast('Banner order updated');
    } catch (err) {
      console.error(err);
      showToast('Could not reorder banners.');
    }
  };

  const handleDelete = async (b: HeroSlide) => {
    try {
      await deleteDoc(doc(db, 'banners', b.id));
      showToast('Banner deleted');
    } catch (err) {
      console.error(err);
      showToast('Could not delete banner.');
    }
  };

  return (
    <div className="space-y-5 animate-pw-fade-in">
      {/* Top Toolbar */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs">
          <label className="font-semibold text-[#334155]">Auto-slide (sec):</label>
          <input
            type="number"
            min={2}
            max={20}
            step={0.5}
            value={slideSeconds}
            onChange={(e) => setSlideSeconds(e.target.value)}
            className="w-16 px-2.5 py-1.5 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
          />
          <button
            type="button"
            onClick={() => {
              void handleSaveDuration();
            }}
            className="px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] font-semibold cursor-pointer"
          >
            Save
          </button>
        </div>

        <div className="flex items-center gap-2">
          {!hasCloudBanners && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => {
                void handleSeed();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-semibold text-[#131921] cursor-pointer"
            >
              {seeding ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
              Import Defaults
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-xs font-bold text-[#131921] cursor-pointer"
          >
            <Plus size={15} /> Add Banner
          </button>
        </div>
      </div>

      {/* Banners List */}
      <div className="grid grid-cols-1 gap-4">
        {allBanners.map((b, idx) => (
          <article
            key={b.id}
            className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="w-full sm:w-44 aspect-[16/9] rounded-md overflow-hidden bg-[#131921] border border-[#E2E8F0] shrink-0">
              <img
                src={b.imageUrl}
                alt={b.headline}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-[11px] font-semibold text-[#FF9900]">{b.eyebrow}</p>
              <h3 className="font-display text-sm font-bold text-[#131921] line-clamp-1">
                {b.headline}
              </h3>
              <p className="text-xs text-[#64748B]">
                Target: <span className="font-semibold text-[#334155]">{b.categoryTarget}</span> · CTA: {b.ctaLabel}
              </p>
              <p className="text-[11px] text-[#64748B]">
                Mobile image:{' '}
                <span className={b.mobileImageUrl?.trim() ? 'font-semibold text-[#047857]' : 'text-[#94A3B8]'}>
                  {b.mobileImageUrl?.trim() ? 'Custom uploaded' : 'Using desktop fallback'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-0.5 mr-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => {
                    void handleReorder(idx, -1);
                  }}
                  aria-label="Move banner up"
                  className="p-1.5 rounded hover:bg-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  disabled={idx === allBanners.length - 1}
                  onClick={() => {
                    void handleReorder(idx, 1);
                  }}
                  aria-label="Move banner down"
                  className="p-1.5 rounded hover:bg-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown size={14} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  void handleToggle(b);
                }}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                  b.active !== false
                    ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                    : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
                }`}
              >
                {b.active !== false ? 'Active' : 'Inactive'}
              </button>
              <button
                type="button"
                onClick={() => openEdit(b)}
                aria-label="Edit banner"
                className="p-1.5 rounded hover:bg-[#E2E8F0] text-[#334155] cursor-pointer"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleDelete(b);
                }}
                aria-label="Delete banner"
                className="p-1.5 rounded hover:bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-pw-fade-in">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#131921]">
                {editing ? 'Edit Hero Banner' : 'Add Hero Banner'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded hover:bg-[#F1F5F9] text-[#64748B] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#131921] mb-1">Eyebrow Label</label>
                <input
                  type="text"
                  value={eyebrow}
                  onChange={(e) => setEyebrow(e.target.value)}
                  placeholder="e.g., Festive Tech Edit"
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#131921] mb-1">Headline *</label>
                <input
                  type="text"
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#131921] mb-1">Subcopy</label>
                <textarea
                  rows={2}
                  value={subcopy}
                  onChange={(e) => setSubcopy(e.target.value)}
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Button Text</label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Target Category</label>
                  <select
                    value={categoryTarget}
                    onChange={(e) => setCategoryTarget(e.target.value)}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  >
                    {categoryNames.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <label className="block font-bold text-[#131921]">
                    Desktop Banner Image URL *
                  </label>
                  <span className="text-[10px] font-medium text-[#64748B]">
                    Recommended: 1600×900 or 942×510
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /src/assets/images/..."
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                {imageUrl.trim() && (
                  <div className="mt-2 aspect-[16/9] w-full rounded border border-[#E2E8F0] overflow-hidden bg-[#131921]">
                    <img
                      src={imageUrl.trim()}
                      alt="Desktop banner preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <label className="block font-bold text-[#131921]">
                    Mobile Banner Image URL (optional)
                  </label>
                  <span className="text-[10px] font-medium text-[#64748B]">
                    Recommended: 800×450 or 4:3
                  </span>
                </div>
                <input
                  type="text"
                  value={mobileImageUrl}
                  onChange={(e) => setMobileImageUrl(e.target.value)}
                  placeholder="Optional mobile crop (falls back to desktop image)"
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                {mobileImageUrl.trim() && (
                  <div className="mt-2 max-w-[260px] aspect-[16/9] w-full rounded border border-[#E2E8F0] overflow-hidden bg-[#131921]">
                    <img
                      src={mobileImageUrl.trim()}
                      alt="Mobile banner preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-[#FF9900]"
                />
                <span className="font-semibold text-[#131921]">Active in carousel</span>
              </label>
              <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#CBD5E1] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-md bg-[#FF9900] hover:bg-[#F3A847] text-xs font-bold text-[#131921] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Save Banner
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
};
