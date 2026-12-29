"use client";
import { useState } from "react";

type P = { id: number; name: string; sku: string; price: number; qty: number; service: boolean };
const peso = (n: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(n);

export function Pos({ products, patients, patientId, action }: {
  products: P[]; patients: { id: number; name: string }[]; patientId?: number; action: (fd: FormData) => Promise<void>;
}) {
  const [cart, setCart] = useState<Record<number, number>>({});
  const [q, setQ] = useState("");
  const [pid, setPid] = useState(patientId ? String(patientId) : "");
  const [paid, setPaid] = useState<string>("");
  const lines = products.filter((p) => cart[p.id]);
  const total = lines.reduce((a, p) => a + p.price * cart[p.id], 0);
  const downpayment = paid === "" ? total : Math.min(total, Math.max(0, Number(paid) || 0));
  const balance = total - downpayment;
  const add = (p: P, d = 1) => setCart((c) => {
    const n = (c[p.id] ?? 0) + d;
    const { [p.id]: _, ...rest } = c;
    return n > 0 ? { ...rest, [p.id]: n } : rest;
  });
  const shown = products.filter((p) => !q || (p.name + p.sku).toLowerCase().includes(q.toLowerCase())).slice(0, 30);
  return (
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      <input type="hidden" name="items" value={JSON.stringify(Object.entries(cart).map(([id, qty]) => ({ id: Number(id), qty })))} />
      <div className="card space-y-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products..." className="inp" />
        <div className="max-h-96 overflow-y-auto">
          {shown.map((p) => (
            <button type="button" key={p.id} onClick={() => add(p)} disabled={!p.service && p.qty <= (cart[p.id] ?? 0)}
              className="flex w-full justify-between border-b px-1 py-1.5 text-left text-sm hover:bg-sky-50 disabled:opacity-40">
              <span>{p.name} <span className="text-slate-400">{p.sku}</span></span>
              <span>{peso(p.price)} · {p.service ? "svc" : `${p.qty} in stock`}</span>
            </button>))}
        </div>
      </div>
      <div className="card space-y-3">
        <div><label className="lbl">Patient</label>
          <select name="patientId" value={pid} onChange={(e) => setPid(e.target.value)} className="inp"><option value="">Walk-in / other customer</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        {!pid && <div><label className="lbl">Customer name (optional)</label>
          <input name="customerName" placeholder="e.g. Juan Dela Cruz" className="inp" /></div>}
        <table className="tbl"><tbody>{lines.map((p) => (
          <tr key={p.id}><td>{p.name}</td>
            <td className="whitespace-nowrap"><button type="button" onClick={() => add(p, -1)} className="px-2">−</button>{cart[p.id]}<button type="button" onClick={() => add(p)} disabled={!p.service && p.qty <= cart[p.id]} className="px-2">+</button></td>
            <td className="text-right">{peso(p.price * cart[p.id])}</td></tr>))}</tbody></table>
        <div className="grid grid-cols-2 gap-2">
          <div><label htmlFor="downpayment" className="lbl">Downpayment (₱)</label><input id="downpayment" name="paid" type="number" min={0} max={total} step="0.01" value={paid} placeholder={String(total)} onChange={(e) => setPaid(e.target.value)} className="inp" /><p className="mt-1 text-xs text-slate-500">Leave empty for full payment.</p></div>
          <div><label htmlFor="balance" className="lbl">Balance (₱)</label><input id="balance" value={peso(balance)} readOnly className="inp" /></div>
          <div className="col-span-2"><label className="lbl">Payment method</label><select name="method" className="inp"><option>CASH</option><option>GCASH</option><option>CARD</option><option>BANK</option></select></div>
        </div>
        <div className="text-right text-lg font-bold">Total {peso(total)}</div>
        <button className="btn w-full" disabled={!lines.length}>Complete sale</button>
      </div>
    </form>
  );
}
