"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi, type Category } from "@/lib/api";
import { ErrorNote, Modal, Notice, areaCls, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { photoToDataUrl } from "@/lib/photo";

export default function CategoriesPage() {
  const [rows, setRows] = useState<Category[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  const load = useCallback(() => adminApi.categories().then(setRows).catch((e) => setError(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);

  async function remove(c: Category) {
    if (!confirm(`Delete the category “${c.name}”?`)) return;
    setError(""); setNotice("");
    try { await adminApi.deleteCategory(c.id); setNotice("Category deleted."); load(); } catch (e) { setError(errMsg(e)); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600">Categories group products in the store and in the seller app. Switch a category off to hide it from sellers without losing its products.</p>
        <button onClick={() => { setNotice(""); setEditing("new"); }} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New category</button>
      </div>
      <ErrorNote message={error} />
      <Notice message={notice} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Category</th><th className="px-4 py-3">Products</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(rows ?? []).map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      {c.imageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={c.imageUrl} alt="" className="size-10 rounded-lg object-cover" />
                        : <span className="size-10 rounded-lg bg-slate-100" />}
                      <span><span className="block font-semibold">{c.name}</span>{c.description && <span className="line-clamp-1 text-xs text-slate-500">{c.description}</span>}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3">{c.productCount}</td>
                  <td className="px-4 py-3 text-slate-500">{c.sortOrder}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.active ? "bg-[#eaf5ee] text-[#1c673e]" : "bg-slate-100 text-slate-500"}`}>{c.active ? "On" : "Off"}</span></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setNotice(""); setEditing(c); }} aria-label={`Edit ${c.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-50"><Pencil className="size-4" /></button>
                    <button onClick={() => remove(c)} aria-label={`Delete ${c.name}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No categories yet. Add the first one so sellers can file their products.</p>}
        {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
      {editing && <CategoryModal category={editing === "new" ? null : editing} onClose={() => setEditing(null)} onDone={(msg) => { setEditing(null); setNotice(msg); load(); }} />}
    </div>
  );
}

function CategoryModal({ category, onClose, onDone }: { category: Category | null; onClose: () => void; onDone: (msg: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<string | undefined>();
  const [removeImage, setRemoveImage] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    try { setImage(await photoToDataUrl(files[0])); setRemoveImage(false); } catch (e) { setError(errMsg(e)); }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name") || "").trim(), description: String(f.get("description") || "").trim() || null,
      sortOrder: Math.max(0, Math.floor(Number(f.get("sortOrder") || 0))), active: f.get("active") === "on",
      ...(image ? { imageDataUrl: image } : removeImage ? { removeImage: true } : {}),
    };
    setBusy(true); setError("");
    try {
      if (category) await adminApi.updateCategory(category.id, body); else await adminApi.createCategory(body);
      onDone(category ? "Category saved." : "Category added.");
    } catch (err) { setError(errMsg(err)); setBusy(false); }
  }
  const shown = image ?? (removeImage ? null : category?.imageUrl);
  return (
    <Modal title={category ? "Edit category" : "New category"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">Name<input name="name" required minLength={2} maxLength={80} defaultValue={category?.name} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Description <span className="font-normal text-slate-500">(optional)</span><textarea name="description" rows={2} maxLength={500} defaultValue={category?.description ?? ""} className={areaCls} /></label>
        <div className="flex items-center gap-3">
          {shown
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={shown} alt="" className="size-14 rounded-xl object-cover" />
            : <span className="grid size-14 place-items-center rounded-xl bg-slate-100 text-[10px] text-slate-400">No picture</span>}
          <button type="button" onClick={() => fileRef.current?.click()} className={ghostBtn}>{shown ? "Change picture" : "Add picture"}</button>
          {shown && <button type="button" onClick={() => { setImage(undefined); setRemoveImage(true); }} className={ghostBtn}>Remove</button>}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files)} />
        </div>
        <label className="block text-sm font-semibold">Order <span className="font-normal text-slate-500">(lower numbers show first)</span><input name="sortOrder" type="number" min={0} defaultValue={category?.sortOrder ?? 0} className={`${inputCls} max-w-[140px]`} /></label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input name="active" type="checkbox" defaultChecked={category?.active ?? true} className="size-4 accent-[#007cc2]" />On (sellers can choose it)</label>
        <ErrorNote message={error} />
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button></div>
      </form>
    </Modal>
  );
}
