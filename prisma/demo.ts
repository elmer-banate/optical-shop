import { tursoConfig } from "../lib/turso";
import { setupDemo } from "./setup-demo";

if (process.env.VERCEL !== "1") throw new Error("Use npm run build locally.");
if ((process.env.SESSION_SECRET?.trim().length ?? 0) < 32) {
  throw new Error("Set SESSION_SECRET to at least 32 random characters in Vercel.");
}
setupDemo(tursoConfig(), process.env.DEMO_ADMIN_PASSWORD).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
