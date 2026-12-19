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
import { DEFAULT_CATEGORY_DOCS, stripUndefined } from '../../data/defaults';
import { useStore } from '../../context/StoreContext';
import type { StoreCategoryDoc } from '../../types';

export const AdminCategories: React.FC = () => {
  const { storeCategories, hasCloudCategories, showToast } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StoreCategoryDoc | null>(null);
  const [name, setName] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const ensureSeededBeforeEdit = async (): Promise<StoreCategoryDoc[]> => {
    if (hasCloudCategories) return storeCategories;
    for (const c of DEFAULT_CATEGORY_DOCS) {
      await setDoc(doc(db, 'categories', c.id), stripUndefined(c));
    }
    return DEFAULT_CATEGORY_DOCS;
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      for (const c of DEFAULT_CATEGORY_DOCS) {
        await setDoc(doc(db, 'categories', c.id), stripUndefined(c));
      }
      showToast('Imported default categories to Firestore');
    } catch (err) {
      console.error(err);
      showToast('Could not import categories. Check Firestore permissions.');
    } finally {
      setSeeding(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setName('');
    setIconUrl('');
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: StoreCategoryDoc) => {
    setEditing(cat);
    setName(cat.name);
    setIconUrl(cat.iconUrl || '');
    setActive(cat.active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const current = await ensureSeededBeforeEdit();
      const id =
        editing?.id ||
        `cat-${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
      const payload: StoreCategoryDoc = {
        id,
        name: name.trim(),
        iconUrl: iconUrl.trim(),
        active,
        order: editing ? editing.order : current.length,
      };
      await setDoc(doc(db, 'categories', id), stripUndefined(payload), { merge: true });
      showToast(editing ? 'Category updated' : 'Category added');
      setModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: StoreCategoryDoc) => {
    try {
      await ensureSeededBeforeEdit();
      await setDoc(
        doc(db, 'categories', cat.id),
        stripUndefined({ ...cat, active: !cat.active }),
        { merge: true }
      );
      showToast(`${cat.name} ${!cat.active ? 'activated' : 'hidden'}`);
    } catch (err) {
      console.error(err);
      showToast('Could not update category.');
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= storeCategories.length) return;
    try {
      const list = [...(await ensureSeededBeforeEdit())];
      const temp = list[index];
      list[index] = list[target];
      list[target] = temp;
      await Promise.all(
        list.map((cat, idx) =>
          setDoc(
            doc(db, 'categories', cat.id),
            stripUndefined({ ...cat, order: idx }),
            { merge: true }
          )
        )
      );
      showToast('Category order updated');
    } catch (err) {
      console.error(err);
      showToast('Could not reorder categories.');
    }
  };

  const handleDelete = async (cat: StoreCategoryDoc) => {
    try {
      await deleteDoc(doc(db, 'categories', cat.id));
      showToast(`Deleted "${cat.name}"`);
    } catch (err) {
      console.error(err);
      showToast('Could not delete category.');
    }
  };

  return (
    <div className="space-y-5 animate-pw-fade-in">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#64748B]">
          Categories appear in the top navigation bar, search dropdown, and filter sidebar.
        </p>
        <div className="flex items-center gap-2">
          {!hasCloudCategories && (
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
            <Plus size={15} /> Add Category
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-5 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Category Name</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {storeCategories.map((cat, idx) => (
              <tr key={cat.id} className="hover:bg-[#F8FAFC]">
                <td className="px-5 py-3 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        void handleReorder(idx, -1);
                      }}
                      aria-label={`Move ${cat.name} up`}
                      className="p-1 rounded hover:bg-[#E2E8F0] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === storeCategories.length - 1}
                      onClick={() => {
                        void handleReorder(idx, 1);
                      }}
                      aria-label={`Move ${cat.name} down`}
                      className="p-1 rounded hover:bg-[#E2E8F0] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {cat.iconUrl ? (
                      <img
                        src={cat.iconUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded object-cover border border-[#E2E8F0]"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded bg-[#F1F5F9] text-[#131921] font-bold flex items-center justify-center text-xs">
                        {cat.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="font-semibold text-[#131921]">{cat.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      void handleToggleActive(cat);
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                      cat.active
                        ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                        : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
                    }`}
                  >
                    {cat.active ? 'Active' : 'Hidden'}
                  </button>
                </td>
                <td className="px-5 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="p-1.5 rounded hover:bg-[#E2E8F0] text-[#334155] cursor-pointer"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleDelete(cat);
                      }}
                      aria-label={`Delete ${cat.name}`}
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
                {editing ? 'Edit Category' : 'Add Category'}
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
                <label className="block font-bold text-[#131921] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Beauty, Grocery, Fitness"
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#131921] mb-1">
                  Icon / Image URL (optional)
                </label>
                <input
                  type="text"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-[#FF9900]"
                />
                <span className="font-semibold text-[#131921]">Active on storefront</span>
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
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
