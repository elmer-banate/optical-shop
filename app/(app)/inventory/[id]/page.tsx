import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { ProductForm, productData } from "@/components/ProductForm";
import { dateTimeFmt } from "@/lib/fmt";
import { revalidatePath } from "next/cache";
import ProductImageUpload from "@/components/ProductImageUpload";
import { ImageValidationError, productImageVersion, saveProductImage } from "@/lib/product-images";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const branchId = await currentBranchId();
  const p = await db.product.findUnique({
    where: { id },
    include: { stocks: { include: { branch: true } }, moves: { orderBy: { createdAt: "desc" }, take: 30 } },
  });
  if (!p) notFound();
  const mine = p.stocks.find((s) => s.branchId === branchId);
  const imageVersion = await productImageVersion(id);

  async function uploadPhoto(_state: { error?: string; success?: boolean }, fd: FormData) {
    "use server";
    await currentBranchId();
    if (!(await db.product.findUnique({ where: { id }, select: { id: true } }))) return { error: "Product not found." };
    const file = fd.get("image");
    if (!(file instanceof File)) return { error: "Choose a photo to upload." };
    try {
      await saveProductImage(id, file);
    } catch (error) {
      return { error: error instanceof ImageValidationError ? error.message : "Unable to save the photo. Please try again." };
    }
    revalidatePath(`/inventory/${id}`);
    revalidatePath("/inventory");
    return { success: true };
  }

  async function update(fd: FormData) {
    "use server";
    await db.product.update({ where: { id }, data: { ...productData(fd), active: fd.get("active") === "on" } });
    redirect(`/inventory/${id}`);
  }
  async function adjust(fd: FormData) {
    "use server";
    const bid = await currentBranchId();
    const delta = Math.trunc(Number(fd.get("delta")));
    if (!delta) return;
    await db.$transaction([
      db.stock.upsert({ where: { productId_branchId: { productId: id, branchId: bid } }, update: { qty: { increment: delta } }, create: { productId: id, branchId: bid, qty: delta } }),
      db.stockMovement.create({ data: { productId: id, branchId: bid, qty: delta, reason: String(fd.get("reason") || "Adjustment") } }),
    ]);
    redirect(`/inventory/${id}`);
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{p.name}</h1>
      <div className="grid gap-6 xl:grid-cols-2">
        <ProductForm action={update} p={p} />
        <div className="space-y-4">
          <ProductImageUpload action={uploadPhoto} imageUrl={imageVersion ? `/api/product-images/${id}?v=${imageVersion}` : null} name={p.name} />
          <div className="card">
            <h2 className="mb-2 font-semibold">Stock by branch</h2>
            {p.stocks.map((s) => <div key={s.id} className="text-sm">{s.branch.name}: <b>{s.qty}</b></div>)}
            <form action={adjust} className="mt-3 flex items-end gap-2">
              <div><label className="lbl">Adjust (this branch: {mine?.qty ?? 0}) +/−</label><input name="delta" type="number" className="inp" required /></div>
              <div className="flex-1"><label className="lbl">Reason</label><input name="reason" placeholder="Restock, damaged, count..." className="inp" /></div>
              <button className="btn">Apply</button>
            </form>
          </div>
          <div className="card"><h2 className="mb-2 font-semibold">Recent movements</h2>
            <table className="tbl"><tbody>{p.moves.map((m) => (
              <tr key={m.id}><td>{dateTimeFmt(m.createdAt)}</td><td className={m.qty < 0 ? "text-red-600" : "text-green-700"}>{m.qty > 0 ? "+" : ""}{m.qty}</td><td>{m.reason}</td></tr>))}</tbody></table></div>
        </div>
      </div>
    </div>
  );
}
