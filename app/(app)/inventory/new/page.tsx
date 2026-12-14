import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { ProductForm, productData } from "@/components/ProductForm";

async function create(fd: FormData) {
  "use server";
  const branchId = await currentBranchId();
  const data = productData(fd);
  const qty = Math.max(0, Number(fd.get("qty")) || 0);
  const p = await db.product.create({ data });
  if (data.category !== "SERVICE") {
    const branches = await db.branch.findMany();
    for (const b of branches) await db.stock.create({ data: { productId: p.id, branchId: b.id, qty: b.id === branchId ? qty : 0 } });
    if (qty) await db.stockMovement.create({ data: { productId: p.id, branchId, qty, reason: "Initial stock" } });
  }
  redirect(`/inventory/${p.id}`);
}

export default function NewProduct() {
  return <div className="space-y-4"><h1 className="text-2xl font-bold">New product</h1><p className="text-sm text-slate-500">Save the product first, then add a photo on its detail page.</p><ProductForm action={create} withQty /></div>;
}
