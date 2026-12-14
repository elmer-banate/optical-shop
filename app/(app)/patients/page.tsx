import Link from "next/link";
import { db } from "@/lib/db";
import { dateFmt } from "@/lib/fmt";

export default async function Patients({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const patients = await db.patient.findMany({
    where: q ? { OR: [{ firstName: { contains: q } }, { lastName: { contains: q } }, { phone: { contains: q } }] } : {},
    orderBy: { lastName: "asc" }, take: 200, include: { exams: { orderBy: { date: "desc" }, take: 1 } },
  });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Patients</h1>
        <Link href="/patients/new" className="btn">+ New patient</Link>
      </div>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search name or phone" className="inp max-w-sm" /><button className="btn-ghost">Search</button></form>
      <div className="card"><table className="tbl">
        <thead><tr><th>Name</th><th>Phone</th><th>Last exam</th></tr></thead>
        <tbody>{patients.map((p) => (
          <tr key={p.id}>
            <td><Link className="text-sky-700 underline" href={`/patients/${p.id}`}>{p.lastName}, {p.firstName}</Link></td>
            <td>{p.phone}</td><td>{dateFmt(p.exams[0]?.date)}</td>
          </tr>))}
        </tbody></table></div>
    </div>
  );
}
