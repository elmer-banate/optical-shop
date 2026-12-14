import { Field } from "./Field";
import type { Product } from "@prisma/client";

export const CATEGORIES = ["FRAME", "LENS", "CONTACT", "SOLUTION", "ACCESSORY", "SERVICE"];

export function ProductForm({ action, p, withQty }: { action: (fd: FormData) => Promise<void>; p?: Product; withQty?: boolean }) {
  return (
    <form action={action} className="card grid max-w-2xl grid-cols-2 gap-3">
      <Field label="SKU" name="sku" defaultValue={p?.sku} required />
      <Field label="Name" name="name" defaultValue={p?.name} required />
      <div><label className="lbl">Category</label>
        <select name="category" defaultValue={p?.category} className="inp">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      <Field label="Brand" name="brand" defaultValue={p?.brand} />
      <Field label="Cost (₱)" name="cost" type="number" defaultValue={p?.cost ?? 0} />
      <Field label="Price (₱)" name="price" type="number" defaultValue={p?.price ?? 0} />
      <Field label="Reorder at" name="reorderAt" type="number" defaultValue={p?.reorderAt ?? 5} />
      {withQty && <Field label="Initial qty (this branch)" name="qty" type="number" defaultValue={0} />}
      {p && <label className="col-span-2 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} /> Active</label>}
      <div className="col-span-2"><button className="btn">Save</button></div>
    </form>
  );
}

export function productData(fd: FormData) {
  const s = (k: string) => String(fd.get(k) ?? "").trim();
  return { sku: s("sku"), name: s("name"), category: s("category"), brand: s("brand"), cost: Number(s("cost")) || 0, price: Number(s("price")) || 0, reorderAt: Number(s("reorderAt")) || 0 };
}
