import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const main = await db.branch.create({ data: { name: "Main Branch", address: "123 Rizal St.", phone: "0917 000 0001" } });
  const b2 = await db.branch.create({ data: { name: "Second Branch", address: "45 Mabini Ave.", phone: "0917 000 0002" } });
  const pw = await bcrypt.hash("admin123", 10);
  await db.user.create({ data: { name: "Superuser", email: "superuser@optical.local", password: await bcrypt.hash("super123", 10), role: "SUPERUSER", branchId: main.id } });
  await db.user.create({ data: { name: "Admin", email: "admin@optical.local", password: pw, role: "ADMIN", branchId: main.id } });
  await db.user.create({ data: { name: "Staff", email: "staff@optical.local", password: await bcrypt.hash("staff123", 10), role: "STAFF", branchId: b2.id } });
  const items = [
    ["FR-001", "Classic Acetate Frame", "FRAME", "Ray", 800, 2200],
    ["FR-002", "Titanium Frame", "FRAME", "Flex", 1500, 3800],
    ["LN-001", "Single Vision Lens (pair)", "LENS", "", 600, 1500],
    ["LN-002", "Progressive Lens (pair)", "LENS", "", 2200, 5500],
    ["CT-001", "Monthly Contact Lens", "CONTACT", "Acuvue", 450, 900],
    ["SL-001", "Lens Solution 360ml", "SOLUTION", "", 150, 320],
    ["SV-001", "Eye Examination Fee", "SERVICE", "", 0, 300],
  ] as const;
  for (const [sku, name, category, brand, cost, price] of items) {
    const p = await db.product.create({ data: { sku, name, category, brand, cost, price } });
    if (category !== "SERVICE")
      for (const b of [main, b2]) await db.stock.create({ data: { productId: p.id, branchId: b.id, qty: 10 } });
  }
  console.log("Seeded. superuser@optical.local / super123, admin@optical.local / admin123, staff@optical.local / staff123");
}
main().finally(() => db.$disconnect());
