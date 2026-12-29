import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { Pos } from "@/components/Pos";

async function createSale(fd: FormData) {
  "use server";
  const branchId = await currentBranchId();
  const items: { id: number; qty: number }[] = JSON.parse(String(fd.get("items") || "[]"));
  if (!items.length) return;
  const patientId = Number(fd.get("patientId")) || null;
  const customerName = patientId ? "" : String(fd.get("customerName") ?? "").trim();
  const method = String(fd.get("method") || "CASH");
  const discount = Math.max(0, Number(fd.get("discount")) || 0);
  const id = await db.$transaction(async (tx) => {
    const prods = await tx.product.findMany({ where: { id: { in: items.map((i) => i.id) } } });
    let sub = 0;
    const lines = items.map((i) => {
      const p = prods.find((x) => x.id === i.id)!;
      sub += p.price * i.qty;
      return { productId: p.id, qty: i.qty, price: p.price, cost: p.cost, service: p.category === "SERVICE", name: p.name };
    });
    const total = Math.max(0, sub - discount);
    const paidRaw = String(fd.get("paid") ?? "").trim();
    const paid = Math.min(total, paidRaw === "" ? total : Math.max(0, Number(paidRaw) || 0));
    for (const l of lines) {
      if (l.service) continue;
      const s = await tx.stock.findUnique({ where: { productId_branchId: { productId: l.productId, branchId } } });
      if (!s || s.qty < l.qty) throw new Error(`Insufficient stock: ${l.name}`);
      await tx.stock.update({ where: { id: s.id }, data: { qty: { decrement: l.qty } } });
      await tx.stockMovement.create({ data: { productId: l.productId, branchId, qty: -l.qty, reason: "Sale" } });
    }
    const count = await tx.sale.count();
    const sale = await tx.sale.create({
      data: {
        number: `OR-${String(count + 1).padStart(6, "0")}`, branchId, patientId, customerName, discount, total, paid, method,
        status: paid >= total ? "PAID" : "OPEN", poDate: new Date(),
        items: { create: lines.map(({ productId, qty, price, cost }) => ({ productId, qty, price, cost })) },
        payments: paid > 0 ? { create: { amount: paid, method } } : undefined,
      },
    });
    return sale.id;
  });
  redirect(`/sales/${id}`);
}

export default async function NewSale({ searchParams }: { searchParams: Promise<{ patient?: string }> }) {
  const branchId = await currentBranchId();
  const patientId = Number((await searchParams).patient) || undefined;
  const [products, patients] = await Promise.all([
    db.product.findMany({ where: { active: true }, include: { stocks: { where: { branchId } } }, orderBy: { name: "asc" } }),
    db.patient.findMany({ orderBy: { lastName: "asc" } }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">New sale</h1>
      <Pos
        action={createSale} patientId={patientId}
        patients={patients.map((p) => ({ id: p.id, name: `${p.lastName}, ${p.firstName}` }))}
        products={products.map((p) => ({ id: p.id, name: p.name, sku: p.sku, price: p.price, qty: p.stocks[0]?.qty ?? 0, service: p.category === "SERVICE" }))}
      />
    </div>
  );
}
