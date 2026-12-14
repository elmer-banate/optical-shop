import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { dateFmt, inputDate, peso } from "@/lib/fmt";

async function addExpense(fd: FormData) {
  "use server";
  const branchId = await currentBranchId();
  await db.expense.create({ data: { branchId, category: String(fd.get("category")), note: String(fd.get("note") ?? ""), amount: Number(fd.get("amount")) || 0, date: new Date(String(fd.get("date"))) } });
  redirect("/finance");
}
async function delExpense(fd: FormData) {
  "use server";
  await db.expense.delete({ where: { id: Number(fd.get("id")) } }).catch(() => {});
  redirect("/finance");
}

export default async function Finance({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  const branchId = await currentBranchId();
  const now = new Date();
  const from = sp.from ? new Date(sp.from) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = sp.to ? new Date(sp.to) : now;
  const toEnd = new Date(new Date(to).setHours(23, 59, 59, 999));
  const [payments, sales, expenses, open] = await Promise.all([
    db.payment.findMany({ where: { sale: { branchId, status: { not: "VOID" } }, createdAt: { gte: from, lte: toEnd } } }),
    db.sale.findMany({ where: { branchId, status: { not: "VOID" }, createdAt: { gte: from, lte: toEnd } }, include: { items: true } }),
    db.expense.findMany({ where: { branchId, date: { gte: from, lte: toEnd } }, orderBy: { date: "desc" } }),
    db.sale.findMany({ where: { branchId, status: "OPEN" } }),
  ]);
  const collected = payments.reduce((a, p) => a + p.amount, 0);
  const revenue = sales.reduce((a, s) => a + s.total, 0);
  const cogs = sales.reduce((a, s) => a + s.items.reduce((b, i) => b + i.cost * i.qty, 0), 0);
  const exp = expenses.reduce((a, e) => a + e.amount, 0);
  const byMethod: Record<string, number> = {};
  payments.forEach((p) => (byMethod[p.method] = (byMethod[p.method] ?? 0) + p.amount));
  const stat = (l: string, v: number, c = "") => <div className="card"><div className="text-xs text-slate-500">{l}</div><div className={`text-xl font-bold ${c}`}>{peso(v)}</div></div>;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Finance</h1>
      <form className="flex items-end gap-2">
        <div><label className="lbl">From</label><input type="date" name="from" defaultValue={inputDate(from)} className="inp" /></div>
        <div><label className="lbl">To</label><input type="date" name="to" defaultValue={inputDate(to)} className="inp" /></div>
        <button className="btn">Apply</button>
      </form>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {stat("Sales (billed)", revenue)}{stat("Cash collected", collected)}{stat("Cost of goods", cogs)}{stat("Expenses", exp)}
        {stat("Net profit", revenue - cogs - exp, revenue - cogs - exp < 0 ? "text-red-600" : "text-green-700")}
      </div>
      <p className="text-sm text-slate-600">Collected by method: {Object.entries(byMethod).map(([m, v]) => `${m} ${peso(v)}`).join(" · ") || "—"} · Outstanding balances: <b>{peso(open.reduce((a, s) => a + s.total - s.paid, 0))}</b></p>
      <div className="grid gap-4 lg:grid-cols-2">
        <form action={addExpense} className="card grid grid-cols-2 gap-2">
          <h2 className="col-span-2 font-semibold">Add expense</h2>
          <input name="date" type="date" defaultValue={inputDate(now)} className="inp" required />
          <select name="category" className="inp">{["Rent", "Utilities", "Salaries", "Supplies", "Supplier payment", "Marketing", "Other"].map((c) => <option key={c}>{c}</option>)}</select>
          <input name="note" placeholder="Note" className="inp" />
          <input name="amount" type="number" step="0.01" placeholder="Amount" className="inp" required />
          <button className="btn col-span-2">Add</button>
        </form>
        <div className="card"><h2 className="mb-2 font-semibold">Expenses</h2>
          <table className="tbl"><tbody>{expenses.map((e) => (
            <tr key={e.id}><td>{dateFmt(e.date)}</td><td>{e.category}</td><td className="hidden md:table-cell">{e.note}</td><td>{peso(e.amount)}</td>
              <td><form action={delExpense}><input type="hidden" name="id" value={e.id} /><button className="text-red-600">✕</button></form></td></tr>))}</tbody></table></div>
      </div>
    </div>
  );
}
