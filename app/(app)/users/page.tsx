import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export default async function Users() {
  const me = await requireAdmin();
  const users = await db.user.findMany({ include: { branch: true }, orderBy: { name: "asc" } });
  const visible = me.role === "SUPERUSER" ? users : users.filter((u) => u.role !== "SUPERUSER");
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Users</h1>
        <Link href="/users/new" className="btn">+ New user</Link>
      </div>
      <div className="card"><table className="tbl">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th className="hidden md:table-cell">Branch</th></tr></thead>
        <tbody>{visible.map((u) => (
          <tr key={u.id}>
            <td><Link className="text-sky-700 underline" href={`/users/${u.id}`}>{u.name}</Link></td>
            <td>{u.email}</td>
            <td>{u.role === "SUPERUSER" ? "Superuser" : u.role === "ADMIN" ? "Administrator" : "Staff"}</td>
            <td className="hidden md:table-cell">{u.branch.name}</td>
          </tr>
        ))}</tbody></table></div>
    </div>
  );
}
