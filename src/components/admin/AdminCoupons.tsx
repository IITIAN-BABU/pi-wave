import React, { useState } from 'react';
import { Database, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { DEFAULT_COUPONS, stripUndefined } from '../../data/defaults';
import { useStore } from '../../context/StoreContext';
import type { CouponDoc } from '../../types';
import { formatINR } from '../../utils/format';

export const AdminCoupons: React.FC = () => {
  const { coupons, hasCloudCoupons, showToast } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CouponDoc | null>(null);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'flat'>('percent');
  const [value, setValue] = useState('10');
  const [minOrder, setMinOrder] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('1500');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const ensureSeeded = async () => {
    if (hasCloudCoupons) return;
    for (const c of DEFAULT_COUPONS) {
      await setDoc(doc(db, 'coupons', c.id), stripUndefined(c));
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await ensureSeeded();
      showToast('Imported default promo codes to Firestore');
    } catch (err) {
      console.error(err);
      showToast('Could not import promo codes.');
    } finally {
      setSeeding(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setCode('');
    setType('percent');
    setValue('10');
    setMinOrder('0');
    setMaxDiscount('1500');
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: CouponDoc) => {
    setEditing(c);
    setCode(c.code);
    setType(c.type);
    setValue(String(c.value));
    setMinOrder(String(c.minOrder));
    setMaxDiscount(c.maxDiscount ? String(c.maxDiscount) : '');
    setActive(c.active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode) return;
    setSaving(true);
    try {
      await ensureSeeded();
      const id = editing?.id || `coupon-${cleanCode.toLowerCase()}-${Date.now().toString().slice(-3)}`;
      const payload: CouponDoc = {
        id,
        code: cleanCode,
        type,
        value: Math.max(1, Number(value) || 0),
        minOrder: Math.max(0, Number(minOrder) || 0),
        maxDiscount:
          type === 'percent' && maxDiscount.trim()
            ? Math.max(1, Number(maxDiscount) || 0)
            : undefined,
        active,
      };
      await setDoc(doc(db, 'coupons', id), stripUndefined(payload), { merge: true });
      showToast(editing ? `Updated ${cleanCode}` : `Created coupon ${cleanCode}`);
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Could not save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c: CouponDoc) => {
    try {
      await ensureSeeded();
      await setDoc(
        doc(db, 'coupons', c.id),
        stripUndefined({ ...c, active: !c.active }),
        { merge: true }
      );
      showToast(`${c.code} ${!c.active ? 'activated' : 'disabled'}`);
    } catch (err) {
      console.error(err);
      showToast('Could not update coupon.');
    }
  };

  const handleDelete = async (c: CouponDoc) => {
    try {
      await deleteDoc(doc(db, 'coupons', c.id));
      showToast(`Deleted coupon ${c.code}`);
    } catch (err) {
      console.error(err);
      showToast('Could not delete coupon.');
    }
  };

  return (
    <div className="space-y-5 animate-pw-fade-in">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#64748B]">
          Active promo codes work instantly on the Pi Wave Checkout page.
        </p>
        <div className="flex items-center gap-2">
          {!hasCloudCoupons && (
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
            <Plus size={15} /> Add Coupon
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-5 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Min Order</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3.5 font-mono font-bold text-[#131921]">
                    {c.code}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#334155] tabular-nums">
                    {c.type === 'percent'
                      ? `${c.value}% off${c.maxDiscount ? ` (up to ${formatINR(c.maxDiscount)})` : ''}`
                      : `Flat ${formatINR(c.value)} off`}
                  </td>
                  <td className="px-4 py-3.5 text-[#64748B] tabular-nums">
                    {c.minOrder > 0 ? formatINR(c.minOrder) : 'No minimum'}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        void handleToggle(c);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                        c.active
                          ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                          : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        aria-label={`Edit ${c.code}`}
                        className="p-1.5 rounded hover:bg-[#E2E8F0] text-[#334155] cursor-pointer"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleDelete(c);
                        }}
                        aria-label={`Delete ${c.code}`}
                        className="p-1.5 rounded hover:bg-[#FEE2E2] text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-lg shadow-2xl overflow-hidden animate-pw-fade-in">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#131921]">
                {editing ? 'Edit Promo Code' : 'Add Promo Code'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#131921] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#131921] mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g., SAVE20"
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md uppercase font-mono focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as 'percent' | 'flat')}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#131921] mb-1">
                    {type === 'percent' ? 'Discount %' : 'Flat ₹'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#131921] mb-1">
                    Min Order Value (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minOrder}
                    onChange={(e) => setMinOrder(e.target.value)}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                {type === 'percent' && (
                  <div>
                    <label className="block font-bold text-[#131921] mb-1">
                      Max Cap (₹, optional)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={maxDiscount}
                      onChange={(e) => setMaxDiscount(e.target.value)}
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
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
                <span className="font-semibold text-[#131921]">Active coupon</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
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
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
