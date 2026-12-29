import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PrintBtn } from "@/components/PrintBtn";
import { dateTimeFmt, inputDate, peso } from "@/lib/fmt";
import { currentBranchId, requireUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import DispensingStatus from "@/components/DispensingStatus";
import { dispensingStatuses, parseOrderDate } from "@/lib/dispensing";

export default async function SalePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ dispensingError?: string }> }) {
  const id = Number((await params).id);
  const { dispensingError } = await searchParams;
  const s = await db.sale.findUnique({ where: { id }, include: { items: { include: { product: true } }, payments: true, patient: true, branch: true } });
  if (!s) notFound();
  const balance = s.total - s.paid;
  const branchId = await currentBranchId();

  async function updateDispensing(fd: FormData) {
    "use server";
    await requireUser();
    const branchId = await currentBranchId();
    const dispensingStatus = String(fd.get("dispensingStatus"));
    const poDate = parseOrderDate(String(fd.get("poDate") || ""));
    const pickupInput = String(fd.get("expectedPickupDate") || "");
    const expectedPickupDate = pickupInput ? parseOrderDate(pickupInput) : null;
    if (!dispensingStatuses.some((status) => status === dispensingStatus) || !poDate || (pickupInput && !expectedPickupDate) || (expectedPickupDate && expectedPickupDate < poDate)) redirect(`/sales/${id}?dispensingError=1`);
    await db.sale.updateMany({ where: { id, branchId, status: { not: "VOID" } }, data: { poDate, expectedPickupDate, dispensingStatus } });
    revalidatePath("/sales");
    revalidatePath("/patients/[id]", "page");
    revalidatePath("/");
    revalidatePath(`/sales/${id}`);
    redirect(`/sales/${id}`);
  }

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
        <div className="flex items-center gap-4">
          <Image src="/presight-logo.jpeg" alt="PreSight Optical Clinic logo" width={1182} height={907} className="h-auto w-20 shrink-0 sm:w-24" priority />
          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-lg font-bold">PRESIGHT OPTICAL CLINIC</h1>
            <p className="text-xs">Zone 4 Curioso Bldg., Brgy. Taban-Fundado, Libmanan Cam Sur<br />Contact Num: 0992-683-0401</p>
          </div>
        </div>
        <p className="text-sm">Receipt {s.number} {s.status === "VOID" && <b className="text-red-600">(VOID)</b>}<br />{dateTimeFmt(s.createdAt)}<br />Customer: {s.patient ? `${s.patient.firstName} ${s.patient.lastName}` : s.customerName || "Walk-in"}</p>
        <div className="space-y-1 text-sm"><div>Order status: <DispensingStatus sale={s} /></div><p>PO Date: {inputDate(s.poDate ?? s.createdAt)} · Expected Pickup: {inputDate(s.expectedPickupDate) || "Not set"}</p></div>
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
      {s.status !== "VOID" && s.branchId === branchId && (
        <form action={updateDispensing} className="card no-print space-y-3">
          <h2 className="font-semibold">Order dispensing</h2>
          {dispensingError && <p role="alert" className="text-sm text-red-700">Choose a valid status and dates. Expected pickup cannot be before the PO date.</p>}
          <div><label htmlFor="po-date" className="lbl">PO Date</label><input id="po-date" name="poDate" type="date" required defaultValue={inputDate(s.poDate ?? s.createdAt)} className="inp" /></div>
          <div><label htmlFor="expected-pickup-date" className="lbl">Expected Pickup Date</label><input id="expected-pickup-date" name="expectedPickupDate" type="date" defaultValue={inputDate(s.expectedPickupDate)} className="inp" /><p className="mt-1 text-xs text-slate-500">Unclaimed orders are overdue after this date (Philippine time). Leave empty if not scheduled.</p></div>
          <div><label htmlFor="dispensing-status" className="lbl">Dispensing status</label><select id="dispensing-status" name="dispensingStatus" defaultValue={s.dispensingStatus} className="inp"><option value="PENDING">Pending</option><option value="READY">Ready for Dispensing</option><option value="DISPENSED">Claimed</option><option value="CANCELLED">Cancelled</option></select><p className="mt-1 text-xs text-slate-500">Cancellation only stops dispensing; it does not void the sale, refund payments, or restore stock.</p></div>
          <button className="btn">Save dispensing details</button>
        </form>
      )}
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
