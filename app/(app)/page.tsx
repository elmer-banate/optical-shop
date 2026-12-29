import Link from "next/link";
import ClinicIcon, { type ClinicIconName } from "@/components/ClinicIcon";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { dateTimeFmt, inputDate, monthlyWeeklyRevenue, peso, startOfDay } from "@/lib/fmt";
import { CashFlowChart, RevenueAreaChart } from "@/components/Charts";
import DispensingStatus from "@/components/DispensingStatus";

export default async function Dashboard() {
  const branchId = await currentBranchId();
  const today = startOfDay();
  const tomorrow = new Date(today.getTime() + 86400000);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const [sales, appts, stocks, open, patients, monthSales, monthPayments, monthExpenses, forDispensing] = await Promise.all([
    db.sale.findMany({ where: { branchId, createdAt: { gte: today }, status: { not: "VOID" } } }),
    db.appointment.findMany({
      where: { branchId, at: { gte: today, lt: tomorrow }, status: "SCHEDULED" },
      include: { patient: true }, orderBy: { at: "asc" },
    }),
    db.stock.findMany({ where: { branchId }, include: { product: true } }),
    db.sale.findMany({ where: { branchId, status: "OPEN" } }),
    db.patient.count(),
    db.sale.findMany({ where: { branchId, status: { not: "VOID" }, createdAt: { gte: monthStart } }, include: { items: true } }),
    db.payment.findMany({ where: { sale: { branchId, status: { not: "VOID" } }, createdAt: { gte: monthStart } }, select: { amount: true } }),
    db.expense.findMany({ where: { branchId, date: { gte: monthStart } }, select: { amount: true } }),
    db.sale.findMany({ where: { branchId, status: { not: "VOID" }, OR: [{ dispensingStatus: "READY" }, { dispensingStatus: "PENDING", expectedPickupDate: { not: null } }] }, include: { patient: true }, orderBy: [{ expectedPickupDate: "asc" }, { poDate: "asc" }, { createdAt: "asc" }] }),
  ]);
  const weekly = monthlyWeeklyRevenue(monthSales);
  const inflows = monthPayments.reduce((a, p) => a + p.amount, 0);
  const cogs = monthSales.reduce((a, s) => a + s.items.reduce((b, i) => b + i.cost * i.qty, 0), 0);
  const expTotal = monthExpenses.reduce((a, e) => a + e.amount, 0);
  const cashFlow = [
    { name: "Cash Inflows", value: inflows, color: "#0f172a" },
    { name: "Cash Outflows", value: cogs, color: "#ef4444" },
    { name: "Store Expenses", value: expTotal, color: "#cbd5e1" },
  ];
  const low = stocks.filter((s) => s.product.active && s.qty <= s.product.reorderAt);
  const receivable = open.reduce((a, s) => a + s.total - s.paid, 0);
  const stat = (label: string, value: string, note: string, icon: ClinicIconName) => (
    <div className="card metric-card">
      <div className="flex items-center justify-between gap-2"><div className="metric-label">{label}</div><span className="metric-icon"><ClinicIcon name={icon} className="h-4 w-4" /></span></div>
      <div className="metric-value">{value}</div><div className="metric-note">{note}</div>
    </div>
  );
  return (
    <div className="space-y-7">
      <div className="flex items-end justify-between gap-4">
        <div><p className="page-eyebrow">AT A GLANCE</p><h1 className="text-3xl font-bold">Dashboard</h1><p className="page-description">A clear overview of your clinic, so you can focus on care.</p></div>
        <div className="no-print flex flex-wrap gap-2"><Link href="/patients/new" className="btn-ghost">+ New patient</Link><Link href="/sales/new" className="btn">+ New sale</Link></div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stat("Sales today", peso(sales.reduce((a, s) => a + s.total, 0)), "Billed sales · current branch", "sales")}
        {stat("Appointments today", String(appts.length), "Scheduled for today", "appointments")}
        {stat("Outstanding balances", peso(receivable), "Open sales · current branch", "finance")}
        {stat("Total patients", String(patients), "Registered across all branches", "patients")}
      </div>
      <section className="card">
        <div className="panel-heading"><h2>For Dispensing <span className="text-sm text-slate-500">({forDispensing.length})</span></h2><Link href="/sales">View sales <span aria-hidden="true">→</span></Link></div>
        <p className="mb-3 text-xs text-slate-500">Ready orders and pending orders with a pickup date · current branch · overdue after the pickup date in Philippine time</p>
        {forDispensing.length === 0 ? <p className="py-4 text-sm text-slate-500">No orders ready or scheduled for dispensing.</p> : (
          <div className="overflow-x-auto"><table className="tbl">
            <thead><tr><th>Patient / Customer</th><th>PO Date</th><th>Expected Pickup</th><th>Order Status</th><th>Receipt</th><th>Balance</th></tr></thead>
            <tbody>{forDispensing.map((sale) => <tr key={sale.id}>
              <td>{sale.patient ? <Link href={`/patients/${sale.patientId}`} className="font-semibold text-teal-700 hover:underline">{sale.patient.lastName}, {sale.patient.firstName}</Link> : sale.customerName || "Walk-in"}</td>
              <td className="whitespace-nowrap">{inputDate(sale.poDate ?? sale.createdAt)}</td>
              <td className="whitespace-nowrap">{inputDate(sale.expectedPickupDate) || "Not set"}</td><td><DispensingStatus sale={sale} /></td>
              <td><Link href={`/sales/${sale.id}`} className="text-teal-700 underline">{sale.number}</Link></td><td>{peso(sale.total - sale.paid)}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card">
          <div className="panel-heading"><h2>Weekly Revenue Progression</h2><Link href="/reports">View reports <span aria-hidden="true">→</span></Link></div>
          <p className="mb-2 text-xs text-slate-500">Monthly sales tracked week-by-week</p>
          <RevenueAreaChart data={weekly} />
        </section>
        <section className="card">
          <div className="panel-heading"><h2>Cash Flow Composition</h2><Link href="/finance">View finance <span aria-hidden="true">→</span></Link></div>
          <p className="mb-2 text-xs text-slate-500">Ratio of inflows, outflows &amp; operational expenses</p>
          <CashFlowChart data={cashFlow} />
        </section>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card">
          <div className="panel-heading"><h2>Today&apos;s appointments</h2><Link href="/appointments">View schedule <span aria-hidden="true">→</span></Link></div>
          {appts.length === 0 && <div className="empty-state"><span className="empty-state-icon"><ClinicIcon name="appointments" className="h-6 w-6" /></span><strong>A little room in your day</strong><p>No scheduled appointments for today. Add an appointment to plan your next visit.</p><Link href="/appointments" className="text-xs font-semibold text-teal-700">Schedule an appointment</Link></div>}
          {appts.map((a) => (
            <div key={a.id} className="dashboard-row">
              <div><Link className="font-semibold text-teal-700 hover:underline" href={`/patients/${a.patientId}`}>{a.patient.lastName}, {a.patient.firstName}</Link><div className="mt-1 text-xs text-slate-500">{dateTimeFmt(a.at)}</div></div><span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{a.type}</span>
            </div>
          ))}
        </section>
        <section className="card">
          <div className="panel-heading"><h2>Inventory watch</h2><Link href="/inventory">View inventory <span aria-hidden="true">→</span></Link></div>
          {low.length === 0 && <div className="empty-state"><span className="empty-state-icon"><ClinicIcon name="inventory" className="h-6 w-6" /></span><strong>No low-stock alerts</strong><p>There are no active products at or below their reorder threshold in this branch.</p><Link href="/inventory" className="text-xs font-semibold text-teal-700">Review your inventory</Link></div>}
          {low.map((s) => (
            <div key={s.id} className="dashboard-row">
              <div><Link href={`/inventory/${s.productId}`} className="font-semibold text-teal-700 hover:underline">{s.product.name}</Link><div className="mt-1 text-xs text-slate-500">{s.product.sku} · Reorder at {s.product.reorderAt}</div></div><span className="stock-badge">{s.qty} left</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
