import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { DailyChart, TopChart, WeeklyChart } from "@/components/Charts";
import { DAY_MS, firstWeekStart, startOfDay, weeklyRevenue } from "@/lib/fmt";

export default async function Reports() {
  const branchId = await currentBranchId();
  const since = new Date(startOfDay().getTime() - 29 * DAY_MS);
  const weekSince = firstWeekStart();
  const [sales, weekSales, items] = await Promise.all([
    db.sale.findMany({ where: { branchId, status: { not: "VOID" }, createdAt: { gte: since } } }),
    db.sale.findMany({ where: { branchId, status: { not: "VOID" }, createdAt: { gte: weekSince } }, select: { createdAt: true, total: true } }),
    db.saleItem.findMany({ where: { sale: { branchId, status: { not: "VOID" }, createdAt: { gte: since } } }, include: { product: true } }),
  ]);
  const days: Record<string, number> = {};
  for (let i = 0; i < 30; i++) days[new Date(since.getTime() + i * 86400000).toISOString().slice(5, 10)] = 0;
  const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(5, 10);
  sales.forEach((s) => { const k = local(s.createdAt); if (k in days) days[k] += s.total; });
  const weeklyData = weeklyRevenue(weekSales).data;
  const top: Record<string, number> = {};
  items.forEach((i) => (top[i.product.name] = (top[i.product.name] ?? 0) + i.qty));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports (last 30 days)</h1>
      <div className="card"><h2 className="mb-2 font-semibold">Daily sales (₱)</h2>
        <DailyChart data={Object.entries(days).map(([day, sales]) => ({ day, sales }))} /></div>
      <div className="card"><h2 className="mb-2 font-semibold">Weekly revenue (₱, last 12 weeks)</h2>
        <WeeklyChart data={weeklyData} /></div>
      <div className="card"><h2 className="mb-2 font-semibold">Top selling products</h2>
        <TopChart data={Object.entries(top).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 8)} /></div>
    </div>
  );
}
