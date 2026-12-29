import Link from "next/link";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { dateFmt, dateTimeFmt, inputDate, peso } from "@/lib/fmt";
import DispensingStatus from "@/components/DispensingStatus";

export default async function Sales() {
  const branchId = await currentBranchId();
  const sales = await db.sale.findMany({ where: { branchId }, include: { patient: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Sales</h1><Link href="/sales/new" className="btn">+ New sale</Link></div>
      <div className="card"><table className="tbl">
        <thead><tr><th>No.</th><th className="hidden md:table-cell">Date</th><th>Customer</th><th>Total</th><th className="hidden md:table-cell">Balance</th><th>Payment Status</th><th>Order Status</th><th>Expected Pickup</th></tr></thead>
        <tbody>{sales.map((s) => (
          <tr key={s.id}>
            <td><Link className="text-sky-700 underline" href={`/sales/${s.id}`}>{s.number}</Link></td>
            <td className="hidden md:table-cell">{dateTimeFmt(s.createdAt)}</td><td>{s.patient ? `${s.patient.lastName}, ${s.patient.firstName}` : s.customerName || "Walk-in"}<div className="text-xs text-slate-500 md:hidden">{dateFmt(s.createdAt)}</div></td>
            <td>{peso(s.total)}</td><td className="hidden md:table-cell">{s.status === "VOID" ? "—" : peso(s.total - s.paid)}</td><td>{s.status}</td><td><DispensingStatus sale={s} /></td><td className="whitespace-nowrap">{inputDate(s.expectedPickupDate) || "Not set"}</td>
          </tr>))}</tbody></table></div>
    </div>
  );
}
