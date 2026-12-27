import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { tursoConfig } from "./turso";

const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? (process.env.VERCEL === "1"
  ? new PrismaClient({ adapter: new PrismaLibSQL(tursoConfig()) })
  : new PrismaClient());
if (process.env.NODE_ENV !== "production") g.prisma = db;
