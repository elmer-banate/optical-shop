import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ExamForm, examData } from "@/components/ExamForm";
import { age, dateFmt } from "@/lib/fmt";
import { EXAM_SECTIONS } from "@/lib/exam-fields";
import { currentBranchId } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export default async function ExamPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> }) {
  const id = Number((await params).id);
  const print = (await searchParams).print;
  const branchId = await currentBranchId();
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const e = await db.examination.findFirst({ where: { id, branchId }, include: { patient: true, branch: true } });
  if (!e) notFound();
  const patientId = e.patientId;
  async function update(fd: FormData) {
    "use server";
    const activeBranch = await currentBranchId();
    const result = await db.examination.updateMany({ where: { id, branchId: activeBranch }, data: examData(fd) });
    if (!result.count) notFound();
    revalidatePath("/exams");
    revalidatePath(`/patients/${patientId}`);
    revalidatePath(`/exams/${id}`);
    redirect(`/exams/${id}`);
  }
  if (print) {
    const row = (l: string, a: string, b: string) => <tr><td className="font-semibold">{l}</td><td>{a}</td><td>{b}</td></tr>;
    return (
      <div className="mx-auto max-w-2xl bg-white p-8">
        <div className="no-print mb-4 flex gap-2"><PrintBtn /><Link href={`/exams/${id}`} className="btn-ghost">Back</Link></div>
        <h1 className="text-center text-xl font-bold">{e.branch.name}</h1>
        <p className="mb-4 text-center text-sm">{e.branch.address} · {e.branch.phone}</p>
        <h2 className="mb-2 text-center font-semibold">{print === "record" ? "PATIENT CLINICAL RECORD" : "EYEGLASS PRESCRIPTION"}</h2>
        <p className="text-sm">Patient: <b>{e.patient.firstName} {e.patient.lastName}</b> {age(e.patient.birthDate) !== null && `(${age(e.patient.birthDate)} y/o)`} · Date: {dateFmt(e.date)}</p>
        {print === "record" ? (
          <div className="my-4 space-y-4 text-sm">
            <section className="space-y-1 whitespace-pre-wrap break-words">
              <p>Address: {e.patient.address || "—"}</p><p>Contact number: {e.patient.phone || "—"}</p>
              <p>Case history for this visit: {e.caseHistory === null ? "Not captured for this visit" : e.caseHistory || "Not entered"}</p><p>Medical history for this visit: {e.medicalHistory === null ? "Not captured for this visit" : e.medicalHistory || "Not entered"}</p>
              <p>Chief complaint: {e.complaint || "—"}</p><p>Visit history: {e.history || "—"}</p>
            </section>
            {EXAM_SECTIONS.map((section) => (
              <section key={section.title} className="break-inside-avoid">
                <h3 className="mb-2 border-b border-slate-200 pb-1 font-semibold">{section.title}</h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {section.fields.map(([name, label]) => <div key={name} className="break-words"><dt className="text-xs text-slate-500">{label}</dt><dd className="whitespace-pre-wrap">{e[name] || "—"}</dd></div>)}
                </dl>
              </section>
            ))}
            <p className="whitespace-pre-wrap break-words">Remarks: {e.remarks || "—"}</p>
          </div>
        ) : (
          <>
            <table className="tbl my-4 text-center"><thead><tr><th></th><th>OD (Right)</th><th>OS (Left)</th></tr></thead><tbody>
              {row("SPH", e.odSph, e.osSph)}{row("CYL", e.odCyl, e.osCyl)}{row("AXIS", e.odAxis, e.osAxis)}{row("ADD", e.odAdd, e.osAdd)}{row("VA", e.odVa, e.osVa)}
            </tbody></table>
            <p className="text-sm">PD: {e.pd || "—"} mm</p>
            <p className="text-sm">Prism: {e.prism || "—"} · Tint: {e.tint || "—"} · Lens type: {e.lensType || "—"}</p>
          </>
        )}
        <p className="text-sm">Diagnosis: {e.diagnosis}</p>
        <p className="text-sm">Advice: {e.advice}</p>
        <p className="text-sm">Next visit: {dateFmt(e.nextVisit)}</p>
        <p className="mt-12 text-sm">______________________<br />{e.examiner || "Optometrist"}</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clinical record — {e.patient.firstName} {e.patient.lastName} ({dateFmt(e.date)})</h1>
        <div className="flex flex-wrap gap-2"><Link href="/exams" className="btn-ghost">All clinical records</Link><Link href={`/exams/${id}?print=record`} className="btn-ghost">Print clinical record</Link><Link href={`/exams/${id}?print=1`} className="btn">Print Rx</Link><Link href={`/patients/${e.patientId}`} className="btn-ghost">Patient</Link></div>
      </div>
      <ExamForm action={update} e={e} patientId={e.patientId} />
    </div>
  );
}

import { PrintBtn } from "@/components/PrintBtn";
