export const dispensingStatuses = ["PENDING", "READY", "DISPENSED", "CANCELLED"] as const;

export function parseOrderDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function dispensingDetails(sale: { status: string; dispensingStatus: string; expectedPickupDate: Date | null }, now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const overdue = sale.status !== "VOID" && ["PENDING", "READY"].includes(sale.dispensingStatus) && !!sale.expectedPickupDate && sale.expectedPickupDate.toISOString().slice(0, 10) < today;
  const labels: Record<string, string> = { PENDING: "Pending", READY: "Ready for Dispensing", DISPENSED: "Claimed", CANCELLED: "Cancelled" };
  const label = sale.status === "VOID" ? "Voided" : labels[sale.dispensingStatus] ?? sale.dispensingStatus;
  const color = sale.status === "VOID" || sale.dispensingStatus === "CANCELLED" ? "bg-slate-100 text-slate-600" : sale.dispensingStatus === "DISPENSED" ? "bg-emerald-50 text-emerald-700" : sale.dispensingStatus === "READY" ? "bg-teal-50 text-teal-700" : "bg-amber-50 text-amber-800";
  return { label, color, overdue };
}
