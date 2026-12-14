import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PrintBtn } from "@/components/PrintBtn";
import { dateTimeFmt, peso } from "@/lib/fmt";

export default async function SalePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const s = await db.sale.findUnique({ where: { id }, include: { items: { include: { product: true } }, payments: true, patient: true, branch: true } });
  if (!s) notFound();
  const balance = s.total - s.paid;

  async function pay(fd: FormData) {
    "use server";
    const sale = await db.sale.findUnique({ where: { id } });
    if (!sale || sale.status !== "OPEN") return;
    const amt = Math.min(sale.total - sale.paid, Math.max(0, Number(fd.get("amount")) || 0));
    if (!amt) return;
    await db.payment.create({ data: { saleId: id, amount: amt, method: String(fd.get("method")) } });
    await db.sale.update({ where: { id }, data: { paid: { increment: amt }, status: sale.paid + amt >= sale.total ? "PAID" : "OPEN" } });
    redirect(`/sales/${id}`);
  }
  async function voidSale() {
    "use server";
    const sale = await db.sale.findUnique({ where: { id }, include: { items: { include: { product: true } } } });
    if (!sale || sale.status === "VOID") return;
    await db.$transaction([
      db.sale.update({ where: { id }, data: { status: "VOID" } }),
      ...sale.items.filter((i) => i.product.category !== "SERVICE").flatMap((i) => [
        db.stock.update({ where: { productId_branchId: { productId: i.productId, branchId: sale.branchId } }, data: { qty: { increment: i.qty } } }),
        db.stockMovement.create({ data: { productId: i.productId, branchId: sale.branchId, qty: i.qty, reason: `Void ${sale.number}` } }),
      ]),
    ]);
    redirect(`/sales/${id}`);
  }
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="no-print flex gap-2"><PrintBtn /><Link href="/sales" className="btn-ghost">Back</Link></div>
      <div className="card space-y-2">
        <h1 className="text-center text-lg font-bold">{s.branch.name}</h1>
        <p className="text-center text-xs">{s.branch.address} · {s.branch.phone}</p>
        <p className="text-sm">Receipt {s.number} {s.status === "VOID" && <b className="text-red-600">(VOID)</b>}<br />{dateTimeFmt(s.createdAt)}<br />Customer: {s.patient ? `${s.patient.firstName} ${s.patient.lastName}` : s.customerName || "Walk-in"}</p>
        <table className="tbl"><tbody>
          {s.items.map((i) => <tr key={i.id}><td>{i.product.name}</td><td>{i.qty} × {peso(i.price)}</td><td className="text-right">{peso(i.qty * i.price)}</td></tr>)}
          {s.discount > 0 && <tr><td colSpan={2}>Discount</td><td className="text-right">−{peso(s.discount)}</td></tr>}
          <tr className="font-bold"><td colSpan={2}>Total</td><td className="text-right">{peso(s.total)}</td></tr>
          <tr><td colSpan={2}>Paid</td><td className="text-right">{peso(s.paid)}</td></tr>
          <tr><td colSpan={2}>Balance</td><td className="text-right">{s.status === "VOID" ? "—" : peso(balance)}</td></tr>
        </tbody></table>
        <h3 className="text-sm font-semibold">Payments</h3>
        {s.payments.map((p) => <div key={p.id} className="text-xs">{dateTimeFmt(p.createdAt)} · {p.method} · {peso(p.amount)}</div>)}
      </div>
      {s.status === "OPEN" && (
        <form action={pay} className="card no-print flex items-end gap-2">
          <div><label className="lbl">Add payment (balance {peso(balance)})</label><input name="amount" type="number" step="0.01" defaultValue={balance} className="inp" /></div>
          <select name="method" className="inp w-28"><option>CASH</option><option>GCASH</option><option>CARD</option><option>BANK</option></select>
          <button className="btn">Pay</button>
        </form>)}
      {s.status !== "VOID" && <form action={voidSale} className="no-print"><button className="text-sm text-red-600 underline">Void sale (restores stock)</button></form>}
    </div>
  );
}
