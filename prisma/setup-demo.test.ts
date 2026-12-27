import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { setupDemo } from "./setup-demo";

test("Turso demo setup preserves users and inventory on redeploy", async () => {
  const filename = "./prisma/demo-" + randomUUID() + ".db";
  const config = { url: "file:" + filename };
  const password = randomUUID();
  await setupDemo(config, password);
  const db = new PrismaClient({ adapter: new PrismaLibSQL(config) });
  try {
    const user = await db.user.findUniqueOrThrow({
      where: { email: "demo@optical.local" }, include: { branch: true },
    });
    assert.equal(user.branch.name, "Main Branch");
    assert.ok(await bcrypt.compare(password, user.password));
    await db.product.create({ data: {
      sku: "TEST", name: "Frame", category: "FRAME",
      image: { create: { version: "1", data: new Uint8Array([1, 2]) } },
    } });
    await setupDemo(config);
    assert.equal(await db.user.count(), 1);
    assert.equal(await db.branch.count(), 1);
    assert.equal(await db.productImage.count(), 1);
  } finally {
    await db.$disconnect();
  }
});
