import bcrypt from "bcryptjs";
import ClinicIcon from "@/components/ClinicIcon";
import LoginPassword from "@/components/LoginPassword";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";

async function login(fd: FormData) {
  "use server";
  const u = await db.user.findUnique({ where: { email: String(fd.get("email")).trim().toLowerCase() } });
  if (!u || !(await bcrypt.compare(String(fd.get("password")), u.password))) redirect("/login?error=1");
  await createSession(u.id);
  redirect("/");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="login-shell">
      <section className="login-story" aria-label="PreSight Optical Clinic">
        <div className="clinic-brand"><span className="brand-mark"><ClinicIcon name="Eye" className="h-7 w-7" /></span><div><div className="brand-name">PreSight<span>.</span></div><div className="brand-caption">OPTICAL CLINIC</div></div></div>
        <div>
          <div className="login-illustration"><ClinicIcon name="Eye" className="h-16 w-16" /></div>
          <h2>A clearer view.<br />Better care.</h2>
          <p>Your patients, appointments, and everyday clinic operations. Together in one thoughtful workspace.</p>
        </div>
        <small className="text-xs text-teal-100/70">Thoughtful care. Clearer vision.</small>
      </section>
      <section className="login-form-panel">
        <form action={login} className="login-form space-y-6">
          <div><p className="page-eyebrow">YOUR CLINIC WORKSPACE</p><h1>Welcome back</h1><p className="page-description">Sign in to manage your clinic and continue caring for your patients.</p></div>
          {error && <p role="alert" className="login-error">Invalid email or password. Please try again.</p>}
          <div className="space-y-4">
            <div><label htmlFor="email" className="lbl">Email address</label><input id="email" name="email" type="email" autoComplete="username" placeholder="Enter your email address" required className="inp" /></div>
            <LoginPassword />
          </div>
          <button className="btn w-full">Sign in to your workspace <span aria-hidden="true">→</span></button>
          <p className="text-center text-xs leading-6 text-slate-500">Authorized clinic staff only.<br />Contact your administrator if you need access.</p>
        </form>
      </section>
    </main>
  );
}
