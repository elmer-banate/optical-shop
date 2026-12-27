export function tursoConfig() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url?.startsWith("libsql://") || !authToken) {
    throw new Error("Set TURSO_DATABASE_URL (libsql://...) and TURSO_AUTH_TOKEN in Vercel.");
  }
  return { url, authToken };
}
