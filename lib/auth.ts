import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";

const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(key());
  (await cookies()).set("session", token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 604800 });
}

export async function destroySession() {
  (await cookies()).delete("session");
}

export async function getUser() {
  const t = (await cookies()).get("session")?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    return await db.user.findUnique({ where: { id: payload.uid as number }, include: { branch: true } });
  } catch {
    return null;
  }
}

export async function requireUser() {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}

/** Admins and superusers have full access; superusers are hidden from other admins in user management. */
export function isAdminRole(role: string) {
  return role === "ADMIN" || role === "SUPERUSER";
}

/** Current working branch: staff are locked to theirs, admins may switch via cookie. */
export async function currentBranchId() {
  const u = await requireUser();
  if (!isAdminRole(u.role)) return u.branchId;
  const c = Number((await cookies()).get("branch")?.value);
  if (c && (await db.branch.findUnique({ where: { id: c } }))) return c;
  return u.branchId;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (!isAdminRole(u.role)) redirect("/");
  return u;
}
