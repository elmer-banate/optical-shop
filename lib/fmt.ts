export const peso = (n: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(n || 0);
export const dateFmt = (d: Date | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—";
export const dateTimeFmt = (d: Date | null | undefined) =>
  d ? new Date(d).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "—";
export const inputDate = (d: Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");
export const inputDateTime = (d: Date) => {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 16);
};
export const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const DAY_MS = 86400000;
export const weekStart = (d: Date) => { // Monday of d's week, local time
  const x = startOfDay(d);
  return new Date(x.getTime() - ((x.getDay() + 6) % 7) * DAY_MS);
};
export const localDateStr = (d: Date) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD
export const firstWeekStart = (weeks = 12) => new Date(weekStart(startOfDay()).getTime() - (weeks - 1) * 7 * DAY_MS);
export const weeklyRevenue = (sales: { createdAt: Date; total: number }[], weeks = 12) => {
  const totals: Record<string, number> = {};
  const first = firstWeekStart(weeks);
  for (let i = 0; i < weeks; i++) totals[localDateStr(new Date(first.getTime() + i * 7 * DAY_MS))] = 0;
  sales.forEach((s) => { const k = localDateStr(weekStart(s.createdAt)); if (k in totals) totals[k] += s.total; });
  return { first, data: Object.entries(totals).map(([week, revenue]) => ({ week: week.slice(5), revenue })) };
};
export const monthlyWeeklyRevenue = (sales: { createdAt: Date; total: number }[], ref = new Date()) => {
  const m = ref.getMonth(), y = ref.getFullYear();
  const totals: number[] = [];
  sales.forEach((s) => {
    const d = new Date(s.createdAt);
    if (d.getFullYear() === y && d.getMonth() === m) {
      const w = Math.floor((d.getDate() - 1) / 7);
      totals[w] = (totals[w] ?? 0) + s.total;
    }
  });
  const weekCount = Math.max(totals.length, Math.ceil(ref.getDate() / 7));
  return Array.from({ length: weekCount }, (_, i) => ({ week: `Week ${i + 1}`, revenue: totals[i] ?? 0 }));
};
export const age = (d: Date | null) =>
  d ? Math.floor((Date.now() - new Date(d).getTime()) / 31557600000) : null;
