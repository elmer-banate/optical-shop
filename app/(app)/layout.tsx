import NavMenu from "@/components/NavMenu";
import ClinicIcon from "@/components/ClinicIcon";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId, destroySession, isAdminRole, requireUser } from "@/lib/auth";

const links = [
  ["/", "Dashboard"],
  ["/patients", "Patients"],
  ["/exams", "Clinical Records"],
  ["/appointments", "Appointments"],
  ["/inventory", "Inventory"],
  ["/sales", "Sales"],
  ["/finance", "Finance"],
  ["/reports", "Reports"],
];

async function logout() {
  "use server";
  await destroySession();
  redirect("/login");
}

async function setBranch(fd: FormData) {
  "use server";
  (await cookies()).set("branch", String(fd.get("branch")), { path: "/" });
  redirect("/");
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const branchId = await currentBranchId();
  const branches = await db.branch.findMany();
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link no-print">Skip to content</a>
      <aside className="clinic-sidebar no-print">
        <div className="clinic-brand">
          <span className="brand-mark"><ClinicIcon name="Eye" className="h-7 w-7" /></span>
          <div><div className="brand-name">PreSight<span>.</span></div><div className="brand-caption">OPTICAL CLINIC</div></div>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <NavMenu links={isAdminRole(user.role) ? [...links, ["/users", "Users"]] : links} />
        <div className="sidebar-footer">
          <div className="branch-panel">
            <div id="branch-label" className="branch-label">Current branch</div>
            {isAdminRole(user.role) ? (
              <form action={setBranch} className="flex gap-2">
                <select id="working-branch" aria-labelledby="branch-label" name="branch" defaultValue={branchId} className="branch-select">
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <button className="branch-button">Go</button>
              </form>
            ) : (
              <div className="text-sm text-white">{branches.find((b) => b.id === branchId)?.name}</div>
            )}
          </div>
          <div className="sidebar-user">
            <span className="user-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-white">{user.name}</div><div className="text-xs text-slate-400">{isAdminRole(user.role) ? "Administrator" : "Clinic staff"}</div></div>
            <form action={logout}><button className="signout-button">Sign out</button></form>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="workspace-header no-print">
          <div><span className="header-eyebrow">CLINIC MANAGEMENT</span><div className="text-sm font-medium text-slate-700">{branches.find((b) => b.id === branchId)?.name}</div></div>
          <span className="local-badge"><span />Local workspace</span>
        </header>
        <main id="main-content" className="page-content">{children}</main>
        <footer className="workspace-footer no-print">PreSight Optical Clinic <span>Thoughtful care. Clearer vision.</span></footer>
      </div>
    </div>
  );
}
