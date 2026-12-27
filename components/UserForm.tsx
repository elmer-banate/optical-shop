import { Field } from "./Field";
import PasswordField from "./PasswordField";
import type { Branch, User } from "@prisma/client";

export const ROLES = ["STAFF", "ADMIN"];

function roleOptions(u?: User) {
  return u?.role === "SUPERUSER" ? ["SUPERUSER", ...ROLES] : ROLES;
}

export function UserForm({ action, u, branches }: { action: (fd: FormData) => Promise<void>; u?: User; branches: Branch[] }) {
  return (
    <form action={action} className="card grid max-w-2xl grid-cols-2 gap-3">
      <Field label="Name" name="name" defaultValue={u?.name} required />
      <Field label="Email" name="email" type="email" defaultValue={u?.email} required />
      <div><label className="lbl">Role</label>
        <select name="role" defaultValue={u?.role ?? "STAFF"} className="inp">{roleOptions(u).map((r) => <option key={r}>{r}</option>)}</select></div>
      <div><label className="lbl">Branch</label>
        <select name="branchId" defaultValue={u?.branchId} className="inp">{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
      <PasswordField label={u ? "New password (leave blank to keep)" : "Password"} required={!u} className="col-span-2" />
      <div className="col-span-2"><button className="btn">Save</button></div>
    </form>
  );
}
