import { createClient } from "@libsql/client";
import { readFileSync, readdirSync } from "node:fs";
import bcrypt from "bcryptjs";

export async function setupDemo(config: { url: string; authToken?: string }, password?: string) {
  const client = createClient(config);
  try {
    await client.execute("CREATE TABLE IF NOT EXISTS _demo_migrations (name TEXT PRIMARY KEY)");
    const applied = await client.execute("SELECT name FROM _demo_migrations");
    const dirs = readdirSync("prisma/migrations", { withFileTypes: true })
      .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
    for (const name of dirs) {
      if (applied.rows.some(row => row.name === name)) continue;
      // Prisma's generated SQL ends each statement with a semicolon at line end.
      const sql = readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8");
      const statements = sql.split(/;[ \t]*\r?$/m).map(s => s.trim()).filter(Boolean);
      await client.migrate([
        ...statements,
        { sql: "INSERT INTO _demo_migrations (name) VALUES (?)", args: [name] },
      ]);
      console.log("Applied", name);
    }

    if ((await client.execute("SELECT 1 FROM User LIMIT 1")).rows.length) return;
    if (!password || password.trim().length < 16) {
      throw new Error("Set DEMO_ADMIN_PASSWORD to at least 16 characters for first deployment.");
    }
    await client.batch([
      "INSERT INTO Branch (name) VALUES ('Main Branch')",
      {
        sql: `INSERT INTO User (name, email, password, role, branchId)
              VALUES ('Demo Admin', 'demo@optical.local', ?, 'SUPERUSER', last_insert_rowid())`,
        args: [await bcrypt.hash(password, 10)],
      },
    ], "write");
  } finally {
    client.close();
  }
}
