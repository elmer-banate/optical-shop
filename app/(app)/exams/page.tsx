import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { dateFmt } from "@/lib/fmt";

export default async function ClinicalRecords({ searchParams }: { searchParams: Promise<{ q?: string; patient?: string }> }) {
  const branchId = await currentBranchId();
  const { q = "", patient } = await searchParams;
  const patientId = patient ? Number(patient) : undefined;
  if (patientId !== undefined && (!Number.isSafeInteger(patientId) || patientId <= 0)) notFound();
  const records = await db.examination.findMany({
    where: {
      branchId,
      ...(patientId ? { patientId } : {}),
      ...(q ? { OR: [
        { patient: { firstName: { contains: q } } }, { patient: { lastName: { contains: q } } },
        { patient: { phone: { contains: q } } }, { examiner: { contains: q } },
      ] } : {}),
    },
    include: { patient: true }, orderBy: [{ date: "desc" }, { id: "desc" }], take: 200,
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="page-eyebrow">PATIENT CARE</p><h1 className="text-2xl font-bold">Clinical Records</h1><p className="page-description">Visit-by-visit history, measurements, and prescriptions for the current branch.</p></div>
        <Link href={patientId ? `/exams/new?patient=${patientId}` : "/exams/new"} className="btn">+ New clinical record</Link>
      </div>
      <form className="flex flex-wrap gap-2">
        {patient && <input type="hidden" name="patient" value={patient} />}
        <label htmlFor="record-search" className="sr-only">Search clinical records</label><input id="record-search" name="q" defaultValue={q} placeholder="Search patient or examiner" className="inp max-w-sm" />
        <button className="btn-ghost">Search</button>{(q || patient) && <Link href="/exams" className="btn-ghost">Clear filters</Link>}
      </form>
      <div className="card"><table className="tbl">
        <thead><tr><th>Date</th><th>Patient</th><th className="hidden md:table-cell">Examiner</th><th className="hidden md:table-cell">Diagnosis</th><th className="hidden md:table-cell">Next visit</th><th>Actions</th></tr></thead>
        <tbody>{records.map((e) => <tr key={e.id}>
          <td className="whitespace-nowrap">{dateFmt(e.date)}</td><td><Link href={`/patients/${e.patientId}`} className="font-medium text-teal-700 hover:underline">{e.patient.lastName}, {e.patient.firstName}</Link></td>
          <td className="hidden md:table-cell">{e.examiner || "—"}</td><td className="hidden max-w-xs break-words md:table-cell">{e.diagnosis || "—"}</td><td className="hidden whitespace-nowrap md:table-cell">{dateFmt(e.nextVisit)}</td>
          <td><div className="flex flex-wrap gap-2"><Link href={`/exams/${e.id}`} className="text-xs font-semibold text-teal-700 underline">Open / edit</Link><Link href={`/exams/${e.id}?print=record`} className="text-xs text-slate-600 underline">Print</Link></div></td>
        </tr>)}
          {!records.length && <tr><td colSpan={6}><div className="empty-state"><strong>No clinical records found</strong><p>Create a record to enter a patient&apos;s history and clinical measurements for a visit.</p><Link href={patientId ? `/exams/new?patient=${patientId}` : "/exams/new"} className="btn">+ New clinical record</Link></div></td></tr>}
        </tbody>
      </table></div>
      <p className="text-xs text-slate-500">Showing up to 200 matching records, newest first. Patient details are shared; clinical records belong to the branch where the visit was recorded.</p>
    </div>
  );
}
