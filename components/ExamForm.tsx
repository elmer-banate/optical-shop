import { Field } from "./Field";
import { inputDate } from "@/lib/fmt";
import { EXAM_SECTIONS, EXAM_TEXT_FIELDS } from "@/lib/exam-fields";
import type { Examination } from "@prisma/client";

export function ExamForm({ action, e, patientId, initialHistory }: { action: (fd: FormData) => Promise<void>; e?: Examination; patientId: number; initialHistory?: { caseHistory: string; medicalHistory: string } }) {
  return (
    <form action={action} className="card max-w-4xl space-y-6">
      <input type="hidden" name="patientId" value={patientId} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Date" name="date" type="date" defaultValue={inputDate(e?.date ?? new Date())} required />
        <Field label="Examiner / Optometrist" name="examiner" defaultValue={e?.examiner} />
        <Field label="Chief complaint" name="complaint" defaultValue={e?.complaint} className="sm:col-span-2" />
        <div><label htmlFor="caseHistory" className="lbl">Case history for this visit</label><textarea id="caseHistory" name="caseHistory" defaultValue={e ? e.caseHistory ?? "" : initialHistory?.caseHistory ?? ""} className="inp" rows={4} /></div>
        <div><label htmlFor="medicalHistory" className="lbl">Medical history for this visit</label><textarea id="medicalHistory" name="medicalHistory" defaultValue={e ? e.medicalHistory ?? "" : initialHistory?.medicalHistory ?? ""} className="inp" rows={4} /></div>
        <p className="text-xs leading-6 text-slate-500 sm:col-span-2">{e ? "History is saved with this visit, independently of the patient profile." : "History is prefilled from the patient profile. Review and edit it before saving this visit."}</p>
        {e && (e.caseHistory === null || e.medicalHistory === null) && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 sm:col-span-2">This older record did not capture all visit-specific history. Missing values are left blank; enter them only if you can verify the history for that visit.</p>}
        <div className="sm:col-span-2"><label htmlFor="history" className="lbl">Visit history / case notes</label><textarea id="history" name="history" defaultValue={e?.history} className="inp" rows={3} /></div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {EXAM_SECTIONS.map((section, index) => (
          <fieldset key={section.title} className={`min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 px-4 pb-4 ${index < 3 ? "" : "lg:col-span-3"}`}>
            <legend className="px-2 text-sm font-bold text-teal-800">{section.title}</legend>
            <div className={`grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 ${index < 3 ? "lg:grid-cols-1" : section.fields.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-2"}`}>
              {section.fields.map(([name, label]) => <Field key={name} name={name} label={label} defaultValue={e?.[name]} />)}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="space-y-3 border-t border-slate-100 pt-4">
        <h3 className="text-sm font-semibold text-slate-700">Assessment and follow-up</h3>
        <Field label="Diagnosis" name="diagnosis" defaultValue={e?.diagnosis} />
        <div><label htmlFor="advice" className="lbl">Advice / Treatment</label><textarea id="advice" name="advice" defaultValue={e?.advice} className="inp" rows={3} /></div>
        <div><label htmlFor="remarks" className="lbl">Remarks</label><textarea id="remarks" name="remarks" defaultValue={e?.remarks} className="inp" rows={3} /></div>
        <Field label="Next visit / follow-up" name="nextVisit" type="date" defaultValue={inputDate(e?.nextVisit)} />
      </div>
      <button className="btn">{e ? "Save clinical record" : "Create clinical record"}</button>
    </form>
  );
}

export function examData(fd: FormData) {
  const d = Object.fromEntries(EXAM_TEXT_FIELDS.map((name) => [name, String(fd.get(name) ?? "").trim()])) as Record<typeof EXAM_TEXT_FIELDS[number], string>;
  const nv = String(fd.get("nextVisit") ?? "");
  return { ...d, date: new Date(String(fd.get("date"))), nextVisit: nv ? new Date(nv) : null };
}
