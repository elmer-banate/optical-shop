import { Field } from "./Field";
import { inputDate } from "@/lib/fmt";
import type { Patient } from "@prisma/client";

export function PatientForm({ action, p }: { action: (fd: FormData) => Promise<void>; p?: Patient }) {
  return (
    <form action={action} className="card grid max-w-2xl grid-cols-2 gap-3">
      <Field label="First name" name="firstName" defaultValue={p?.firstName} required />
      <Field label="Last name" name="lastName" defaultValue={p?.lastName} required />
      <Field label="Birth date" name="birthDate" type="date" defaultValue={inputDate(p?.birthDate)} />
      <div><label className="lbl">Gender</label>
        <select name="gender" defaultValue={p?.gender ?? ""} className="inp"><option value=""></option><option>Male</option><option>Female</option><option>Other</option></select></div>
      <Field label="Phone" name="phone" defaultValue={p?.phone} />
      <Field label="Email" name="email" type="email" defaultValue={p?.email} />
      <Field label="Address" name="address" defaultValue={p?.address} className="col-span-2" />
      <div className="col-span-2"><label htmlFor="caseHistory" className="lbl">General case history (profile)</label><textarea id="caseHistory" name="caseHistory" defaultValue={p?.caseHistory} className="inp" rows={3} /></div>
      <div className="col-span-2"><label htmlFor="medicalHistory" className="lbl">General medical history (profile)</label><textarea id="medicalHistory" name="medicalHistory" defaultValue={p?.medicalHistory} className="inp" rows={3} /></div>
      <div className="col-span-2"><label htmlFor="notes" className="lbl">Notes (allergies, conditions)</label><textarea id="notes" name="notes" defaultValue={p?.notes} className="inp" rows={3} /></div>
      <p className="col-span-2 rounded-xl bg-teal-50 p-3 text-xs leading-6 text-teal-900">This section saves personal details and general history. {p ? "Choose New clinical record to enter visit-specific history, Unaided VA, Pinhole VA, Covert Test, and prescriptions." : "Save the patient first, then choose New clinical record to enter visit-specific history and measurements."} Changes to this profile do not overwrite history in saved clinical records.</p>
      <div className="col-span-2"><button className="btn">Save</button></div>
    </form>
  );
}

export function patientData(fd: FormData) {
  const s = (k: string) => String(fd.get(k) ?? "").trim();
  return {
    firstName: s("firstName"), lastName: s("lastName"), gender: s("gender"), phone: s("phone"),
    email: s("email"), address: s("address"), notes: s("notes"),
    caseHistory: s("caseHistory"), medicalHistory: s("medicalHistory"),
    birthDate: s("birthDate") ? new Date(s("birthDate")) : null,
  };
}
