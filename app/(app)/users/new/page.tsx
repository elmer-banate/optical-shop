import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { UserForm } from "@/components/UserForm";

async function create(fd: FormData) {
  "use server";
  await requireAdmin();
  const email = String(fd.get("email")).trim().toLowerCase();
  if (await db.user.findUnique({ where: { email } })) redirect("/users/new?error=email");
  await db.user.create({
    data: {
      name: String(fd.get("name")).trim(),
      email,
      password: await bcrypt.hash(String(fd.get("password")), 10),
      role: String(fd.get("role")) === "ADMIN" ? "ADMIN" : "STAFF",
      branchId: Number(fd.get("branchId")),
    },
  });
  redirect("/users");
}

export default async function NewUser({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { error } = await searchParams;
  const branches = await db.branch.findMany();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">New user</h1>
      {error === "email" && <p role="alert" className="text-sm text-red-600">A user with that email already exists.</p>}
      <UserForm action={create} branches={branches} />
    </div>
  );
}
