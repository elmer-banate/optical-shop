import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PatientForm, patientData } from "@/components/PatientForm";
import { age, dateFmt, dateTimeFmt, peso } from "@/lib/fmt";
import PatientClinicalRecords from "@/components/PatientClinicalRecords";
import { currentBranchId } from "@/lib/auth";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const branchId = await currentBranchId();
  const p = await db.patient.findUnique({
    where: { id },
    include: {
      exams: { where: { branchId }, orderBy: [{ date: "desc" }, { id: "desc" }] },
      sales: { orderBy: { createdAt: "desc" } },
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
          <div className="card"><h2 className="mb-2 font-semibold">Purchases</h2>
            <table className="tbl"><tbody>{p.sales.map((s) => (
              <tr key={s.id}><td>{dateFmt(s.createdAt)}</td><td><Link className="text-sky-700 underline" href={`/sales/${s.id}`}>{s.number}</Link></td><td>{peso(s.total)}</td><td>{s.status}</td></tr>))}</tbody></table></div>
          <div className="card"><h2 className="mb-2 font-semibold">Appointments</h2>
            <table className="tbl"><tbody>{p.appointments.map((a) => (
              <tr key={a.id}><td>{dateTimeFmt(a.at)}</td><td>{a.type}</td><td>{a.status}</td></tr>))}</tbody></table></div>
        </div>
      </div>
    </div>
  );
}
