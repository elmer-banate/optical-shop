import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const EMAIL = "admin@optical.local";
const PASSWORD = "admin123";

async function main() {
  const password = await bcrypt.hash(PASSWORD, 10);
  const existing = await db.user.findUnique({ where: { email: EMAIL } });
  if (existing) {
    await db.user.update({ where: { email: EMAIL }, data: { password, role: "ADMIN" } });
    console.log(`Reset password for ${EMAIL} to "${PASSWORD}"`);
  } else {
    const branch = await db.branch.findFirst();
    if (!branch) throw new Error("No branch found — run `npm run seed` first.");
    await db.user.create({ data: { name: "Admin", email: EMAIL, password, role: "ADMIN", branchId: branch.id } });
    console.log(`Admin user did not exist — created ${EMAIL} / ${PASSWORD}`);
  }
}

main().finally(() => db.$disconnect());
