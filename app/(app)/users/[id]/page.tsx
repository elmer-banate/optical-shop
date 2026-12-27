import bcrypt from "bcryptjs";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { UserForm } from "@/components/UserForm";

async function update(id: number, fd: FormData) {
  "use server";
  const me = await requireAdmin();
  const target = await db.user.findUnique({ where: { id } });
  if (!target) redirect("/users");
  if (target.role === "SUPERUSER" && me.role !== "SUPERUSER") redirect("/users");
  const email = String(fd.get("email")).trim().toLowerCase();
  if (await db.user.findFirst({ where: { email, id: { not: id } } })) redirect(`/users/${id}?error=email`);
  const requestedRole = String(fd.get("role"));
  const role = target.role === "SUPERUSER" ? "SUPERUSER" : requestedRole === "ADMIN" ? "ADMIN" : "STAFF";
  if (target.role === "ADMIN" && role !== "ADMIN" && (await db.user.count({ where: { role: "ADMIN" } })) <= 1) {
    redirect(`/users/${id}?error=last-admin`);
  }
  const password = String(fd.get("password"));
  await db.user.update({
    where: { id },
    data: {
      name: String(fd.get("name")).trim(),
      email,
      role,
      branchId: Number(fd.get("branchId")),
      ...(password ? { password: await bcrypt.hash(password, 10) } : {}),
    },
  });
  if (me.id === id && role !== "ADMIN") redirect("/");
  redirect("/users");
}

async function remove(id: number) {
  "use server";
  const me = await requireAdmin();
  if (me.id === id) redirect(`/users/${id}?error=self-delete`);
  const target = await db.user.findUnique({ where: { id } });
  if (target?.role === "SUPERUSER") redirect("/users");
  if (target?.role === "ADMIN" && (await db.user.count({ where: { role: "ADMIN" } })) <= 1) {
    redirect(`/users/${id}?error=last-admin`);
  }
  await db.user.delete({ where: { id } });
  redirect("/users");
}

const ERRORS: Record<string, string> = {
  email: "A user with that email already exists.",
  "last-admin": "You cannot demote or delete the last administrator.",
  "self-delete": "You cannot delete your own account.",
};

export default async function EditUser({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  const { error } = await searchParams;
  const u = await db.user.findUnique({ where: { id: Number(id) } });
  if (!u || (u.role === "SUPERUSER" && me.role !== "SUPERUSER")) notFound();
  const branches = await db.branch.findMany();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Edit user</h1>
      {error && <p role="alert" className="text-sm text-red-600">{ERRORS[error] ?? "Something went wrong."}</p>}
      <UserForm action={update.bind(null, u.id)} u={u} branches={branches} />
      {me.id !== u.id && (
        <form action={remove.bind(null, u.id)} className="max-w-2xl">
          <button className="btn-ghost text-red-600">Delete user</button>
        </form>
      )}
      <p className="text-sm"><Link href="/users" className="text-sky-700 underline">← Back to users</Link></p>
    </div>
  );
}
