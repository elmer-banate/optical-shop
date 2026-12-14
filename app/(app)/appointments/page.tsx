import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { sendEmail, sendSms } from "@/lib/notify";
import { dateTimeFmt, inputDateTime } from "@/lib/fmt";

async function create(fd: FormData) {
  "use server";
  const branchId = await currentBranchId();
  await db.appointment.create({ data: { branchId, patientId: Number(fd.get("patientId")), at: new Date(String(fd.get("at"))), type: String(fd.get("type")), notes: String(fd.get("notes") ?? "") } });
  redirect("/appointments");
}
async function setStatus(fd: FormData) {
  "use server";
  await db.appointment.update({ where: { id: Number(fd.get("id")) }, data: { status: String(fd.get("status")) } });
  redirect("/appointments");
}
async function remind(fd: FormData) {
  "use server";
  const id = Number(fd.get("id"));
  const a = await db.appointment.findUnique({ where: { id }, include: { patient: true, branch: true } });
  if (!a) return;
  const msg = `Hi ${a.patient.firstName}, reminder of your ${a.type.toLowerCase()} appointment at ${a.branch.name} on ${dateTimeFmt(a.at)}.`;
  if (a.patient.phone && (await sendSms(a.patient.phone, msg))) await db.reminder.create({ data: { appointmentId: id, channel: "SMS", message: msg } });
  if (a.patient.email && (await sendEmail(a.patient.email, "Appointment reminder", msg))) await db.reminder.create({ data: { appointmentId: id, channel: "EMAIL", message: msg } });
  redirect("/appointments");
}

export default async function Appointments({ searchParams }: { searchParams: Promise<{ patient?: string; all?: string }> }) {
  const sp = await searchParams;
  const branchId = await currentBranchId();
  const [appts, patients] = await Promise.all([
    db.appointment.findMany({
      where: { branchId, ...(sp.all ? {} : { at: { gte: new Date(Date.now() - 86400000) } }) },
      include: { patient: true, reminders: true }, orderBy: { at: sp.all ? "desc" : "asc" }, take: 300,
    }),
    db.patient.findMany({ orderBy: { lastName: "asc" } }),
  ]);
  const overdue = await db.examination.findMany({
    where: { branchId, nextVisit: { lt: new Date() }, patient: { appointments: { none: { at: { gte: new Date() } } } } },
    include: { patient: true }, orderBy: { nextVisit: "asc" }, take: 20,
  });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Appointments & follow-ups</h1>
        <Link href={sp.all ? "/appointments" : "/appointments?all=1"} className="btn-ghost">{sp.all ? "Upcoming only" : "Show all"}</Link></div>
      <form action={create} className="card grid grid-cols-2 gap-2 lg:grid-cols-5">
        <select name="patientId" defaultValue={sp.patient} className="inp" required><option value="">Patient…</option>{patients.map((p) => <option key={p.id} value={p.id}>{p.lastName}, {p.firstName}</option>)}</select>
        <input type="datetime-local" name="at" defaultValue={inputDateTime(new Date(Date.now() + 86400000))} className="inp" required />
        <select name="type" className="inp"><option>EXAM</option><option>FOLLOWUP</option><option>PICKUP</option><option>ADJUSTMENT</option></select>
        <input name="notes" placeholder="Notes" className="inp" />
        <button className="btn">Schedule</button>
      </form>
      <div className="card"><table className="tbl">
        <thead><tr><th>When</th><th>Patient</th><th className="hidden md:table-cell">Type</th><th>Status</th><th className="hidden md:table-cell">Reminders</th><th></th></tr></thead>
        <tbody>{appts.map((a) => (
          <tr key={a.id}>
            <td>{dateTimeFmt(a.at)}</td>
            <td><Link className="text-sky-700 underline" href={`/patients/${a.patientId}`}>{a.patient.lastName}, {a.patient.firstName}</Link><div className="text-xs text-slate-500"><span className="md:hidden">{a.type} · </span>{a.patient.phone}</div></td>
            <td className="hidden md:table-cell">{a.type}</td><td>{a.status}</td><td className="hidden md:table-cell">{a.reminders.length}</td>
            <td className="flex flex-wrap gap-1">
              {a.status === "SCHEDULED" && <>
                <form action={remind}><input type="hidden" name="id" value={a.id} /><button className="btn-ghost">Remind</button></form>
                {["DONE", "NOSHOW", "CANCELLED"].map((s) => (
                  <form key={s} action={setStatus}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="status" value={s} /><button className="btn-ghost">{s}</button></form>))}
              </>}
            </td>
          </tr>))}</tbody></table></div>
      <div className="card"><h2 className="mb-2 font-semibold">Overdue follow-ups (no upcoming appointment)</h2>
        {overdue.length === 0 && <p className="text-sm text-slate-500">None.</p>}
        {overdue.map((e) => <div key={e.id} className="text-sm"><Link className="text-sky-700 underline" href={`/appointments?patient=${e.patientId}`}>{e.patient.lastName}, {e.patient.firstName}</Link> — due {dateTimeFmt(e.nextVisit)}</div>)}
      </div>
    </div>
  );
}
