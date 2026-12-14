import Link from "next/link";
import type { Examination } from "@prisma/client";
import { dateFmt } from "@/lib/fmt";
import { EXAM_SECTIONS } from "@/lib/exam-fields";

export default function PatientClinicalRecords({ records, patientId }: { records: Examination[]; patientId: number }) {
  return (
    <section className="space-y-4" aria-labelledby="patient-records-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="patient-records-heading" className="text-lg font-bold">Clinical records <span className="text-sm font-normal text-slate-500">({records.length})</span></h2><p className="mt-1 text-xs text-slate-500">All visits in the current branch, newest first. Each visit includes its saved history and measurements.</p></div>
        <div className="flex flex-wrap gap-2"><Link href={`/exams?patient=${patientId}`} className="btn-ghost">View records table</Link><Link href={`/exams/new?patient=${patientId}`} className="btn">+ New clinical record</Link></div>
      </div>
      {!records.length && <div className="card empty-state"><strong>No clinical records in this branch yet</strong><p>Create a clinical record to enter this patient&apos;s history, measurements, and prescriptions.</p><Link href={`/exams/new?patient=${patientId}`} className="btn">Create first clinical record</Link></div>}
      {records.map((record) => (
        <article key={record.id} className="card space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div><h3 className="font-bold text-teal-900">{dateFmt(record.date)} <span className="text-xs font-normal text-slate-500">· Record #{record.id}</span></h3><p className="mt-1 text-xs text-slate-500">Examiner: {record.examiner || "Not recorded"} · Next visit: {dateFmt(record.nextVisit)}</p></div>
            <div className="no-print flex flex-wrap gap-2"><Link href={`/exams/${record.id}`} className="btn-ghost">Open / edit</Link><Link href={`/exams/${record.id}?print=record`} className="btn-ghost">Print record</Link><Link href={`/exams/${record.id}?print=1`} className="btn-ghost">Print Rx</Link></div>
          </header>
          <dl className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
            <div><dt className="lbl">Case history for this visit</dt><dd className="whitespace-pre-wrap break-words">{record.caseHistory === null ? "Not captured for this visit" : record.caseHistory || "Not entered"}</dd></div>
            <div><dt className="lbl">Medical history for this visit</dt><dd className="whitespace-pre-wrap break-words">{record.medicalHistory === null ? "Not captured for this visit" : record.medicalHistory || "Not entered"}</dd></div>
            <div><dt className="lbl">Chief complaint</dt><dd className="whitespace-pre-wrap break-words">{record.complaint || "Not recorded"}</dd></div>
            <div><dt className="lbl">Visit history / case notes</dt><dd className="whitespace-pre-wrap break-words">{record.history || "Not recorded"}</dd></div>
          </dl>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {EXAM_SECTIONS.map((section) => (
              <section key={section.title} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <h4 className="mb-3 text-sm font-bold text-teal-800">{section.title}</h4>
                <dl className="space-y-2 text-xs">{section.fields.map(([name, label]) => <div key={name} className="grid grid-cols-2 gap-3"><dt className="text-slate-500">{label}</dt><dd className="whitespace-pre-wrap break-words text-right font-medium text-slate-700">{record[name] || "Not recorded"}</dd></div>)}</dl>
              </section>
            ))}
          </div>
          <dl className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 text-sm md:grid-cols-3">
            <div><dt className="lbl">Diagnosis</dt><dd className="whitespace-pre-wrap break-words">{record.diagnosis || "Not recorded"}</dd></div>
            <div><dt className="lbl">Advice / Treatment</dt><dd className="whitespace-pre-wrap break-words">{record.advice || "Not recorded"}</dd></div>
            <div><dt className="lbl">Remarks</dt><dd className="whitespace-pre-wrap break-words">{record.remarks || "Not recorded"}</dd></div>
          </dl>
        </article>
      ))}
    </section>
  );
}
