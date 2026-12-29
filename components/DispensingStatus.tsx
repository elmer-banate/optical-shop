import { dispensingDetails } from "@/lib/dispensing";

export default function DispensingStatus({ sale }: { sale: { status: string; dispensingStatus: string; expectedPickupDate: Date | null } }) {
  const { label, color, overdue } = dispensingDetails(sale);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span className={`rounded-md px-2 py-1 text-xs font-semibold ${color}`}>{label}</span>
      {overdue && <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">Overdue</span>}
    </span>
  );
}
