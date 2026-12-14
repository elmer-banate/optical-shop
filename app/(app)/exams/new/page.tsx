import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { ExamForm, examData } from "@/components/ExamForm";

async function create(fd: FormData) {
  "use server";
  const branchId = await currentBranchId();
  const patientId = Number(fd.get("patientId"));
  if (!Number.isSafeInteger(patientId) || patientId <= 0 || !(await db.patient.findUnique({ where: { id: patientId }, select: { id: true } }))) notFound();
  const data = examData(fd);
  const e = await db.$transaction(async (tx) => {
    const record = await tx.examination.create({ data: { ...data, patientId, branchId } });
    if (record.nextVisit)
      await tx.appointment.create({ data: { patientId, branchId, at: record.nextVisit, type: "FOLLOWUP", notes: `From exam #${record.id}` } });
    return record;
  });
  revalidatePath("/exams");
  revalidatePath(`/patients/${patientId}`);
  redirect(`/exams/${e.id}`);
}

export default async function NewExam({ searchParams }: { searchParams: Promise<{ patient?: string; q?: string }> }) {
  await currentBranchId();
  const { patient, q = "" } = await searchParams;
  if (!patient) {
    const patients = await db.patient.findMany({
      where: q ? { OR: [{ firstName: { contains: q } }, { lastName: { contains: q } }, { phone: { contains: q } }] } : {},
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }], take: 100,
    });
    return (
      <div className="space-y-5">
        <div><p className="page-eyebrow">CLINICAL RECORDS</p><h1 className="text-2xl font-bold">New clinical record</h1><p className="page-description">First select a patient, then enter the history and clinical measurements for this visit.</p></div>
        <form className="flex flex-wrap gap-2"><label htmlFor="patient-search" className="sr-only">Search patients</label><input id="patient-search" name="q" defaultValue={q} placeholder="Search patient name or phone" className="inp max-w-sm" /><button className="btn-ghost">Search</button></form>
        <div className="card"><table className="tbl"><thead><tr><th>Patient</th><th>Contact number</th><th></th></tr></thead><tbody>
          {patients.map((p) => <tr key={p.id}><td>{p.lastName}, {p.firstName}</td><td>{p.phone || "—"}</td><td><Link className="btn-ghost" href={`/exams/new?patient=${p.id}`}>Select patient</Link></td></tr>)}
          {!patients.length && <tr><td colSpan={3}>No matching patients. <Link className="font-semibold text-teal-700 underline" href="/patients/new">Create a patient first</Link>.</td></tr>}
        </tbody></table></div>
        <Link href="/exams" className="btn-ghost">Back to clinical records</Link>
      </div>
    );
  }
  const id = Number(patient);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const p = await db.patient.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="page-eyebrow">CLINICAL RECORDS</p><h1 className="text-2xl font-bold">New clinical record</h1><p className="page-description">Patient: {p.firstName} {p.lastName}. Enter the findings for this visit below.</p></div><Link href="/exams/new" className="btn-ghost">Change patient</Link></div>
      <p className="text-sm text-slate-500">Setting a next-visit date automatically creates a follow-up appointment.</p>
      <ExamForm key={id} action={create} patientId={id} initialHistory={{ caseHistory: p.caseHistory, medicalHistory: p.medicalHistory }} />
    </div>
  );
}
