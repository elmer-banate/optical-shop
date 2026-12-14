import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PatientForm, patientData } from "@/components/PatientForm";

async function create(fd: FormData) {
  "use server";
  const p = await db.patient.create({ data: patientData(fd) });
  redirect(`/patients/${p.id}`);
}

export default function NewPatient() {
  return <div className="space-y-4"><h1 className="text-2xl font-bold">New patient</h1><PatientForm action={create} /></div>;
}
