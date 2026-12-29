import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PatientForm, patientData } from "@/components/PatientForm";
import { age, dateFmt, dateTimeFmt, peso } from "@/lib/fmt";
import PatientClinicalRecords from "@/components/PatientClinicalRecords";
import { currentBranchId } from "@/lib/auth";
import DispensingStatus from "@/components/DispensingStatus";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const branchId = await currentBranchId();
  const p = await db.patient.findUnique({
    where: { id },
    include: {
      exams: { where: { branchId }, orderBy: [{ date: "desc" }, { id: "desc" }] },
      sales: { include: { items: { include: { product: true } } }, orderBy: { createdAt: "desc" } },
      appointments: { orderBy: { at: "desc" } },
    },
  });
  if (!p) notFound();
  async function update(fd: FormData) {
    "use server";
    await db.patient.update({ where: { id }, data: patientData(fd) });
    redirect(`/patients/${id}`);
  }
  async function remove() {
    "use server";
    await db.patient.delete({ where: { id } }).catch(() => {});
    redirect("/patients");
  }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{p.firstName} {p.lastName} {age(p.birthDate) !== null && <span className="text-base font-normal text-slate-500">({age(p.birthDate)} y/o)</span>}</h1>
        <div className="flex gap-2">
          <Link href={`/exams/new?patient=${id}`} className="btn">+ New clinical record</Link>
          <Link href={`/appointments?patient=${id}`} className="btn-ghost">+ Appointment</Link>
          <Link href={`/sales/new?patient=${id}`} className="btn-ghost">+ Sale</Link>
        </div>
      </div>
      <PatientClinicalRecords records={p.exams} patientId={id} />
      <div className="grid gap-6 xl:grid-cols-2">
        <div><PatientForm action={update} p={p} />
          <form action={remove} className="mt-2"><button className="text-sm text-red-600 underline">Delete patient (and records)</button></form></div>
        <div className="space-y-4">
          <div className="card space-y-4"><h2 className="font-semibold">Sales &amp; Eye Examinations</h2>
            <div>
              <h3 className="mb-2 text-sm font-semibold">Product purchases &amp; billed services</h3>
              <div className="overflow-x-auto"><table className="tbl">
                <thead><tr><th>Date / Receipt</th><th>Products / Services</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead>
                <tbody>{p.sales.map((s) => (
                  <tr key={s.id}>
                    <td className="whitespace-nowrap">{dateFmt(s.createdAt)}<br /><Link className="text-sky-700 underline" href={`/sales/${s.id}`}>{s.number}</Link></td>
                    <td>{s.items.map((item) => <div key={item.id} className="text-sm">{item.qty} × {item.product.name}<span className="block text-xs text-slate-500">{item.product.category === "SERVICE" ? "Service" : "Product"} · {peso(item.qty * item.price)}</span></div>)}</td>
                    <td>{peso(s.total)}</td><td>{s.status === "VOID" ? "—" : peso(s.total - s.paid)}</td><td><div className="mb-1 text-xs">Payment: {s.status}</div><DispensingStatus sale={s} /></td>
                  </tr>))}
                  {!p.sales.length && <tr><td colSpan={5} className="text-sm text-slate-500">No sales recorded.</td></tr>}
                </tbody>
              </table></div>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Eye examination visits</h3>
              <p className="mb-2 text-xs text-slate-500">Clinical records for the current branch. Examination fees, when billed, appear in sales above; these visits are not additional charges.</p>
              <table className="tbl"><thead><tr><th>Date</th><th>Clinical record</th><th>Examiner</th></tr></thead><tbody>{p.exams.map((exam) => (
                <tr key={exam.id}><td>{dateFmt(exam.date)}</td><td><Link className="text-sky-700 underline" href={`/exams/${exam.id}`}>Eye examination #{exam.id}</Link></td><td>{exam.examiner || "—"}</td></tr>))}
                {!p.exams.length && <tr><td colSpan={3} className="text-sm text-slate-500">No eye examinations recorded for this branch.</td></tr>}
              </tbody></table>
            </div>
          </div>
          <div className="card"><h2 className="mb-2 font-semibold">Appointments</h2>
            <table className="tbl"><tbody>{p.appointments.map((a) => (
              <tr key={a.id}><td>{dateTimeFmt(a.at)}</td><td>{a.type}</td><td>{a.status}</td></tr>))}</tbody></table></div>
        </div>
      </div>
    </div>
  );
}
