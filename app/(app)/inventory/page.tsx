import Link from "next/link";
import Image from "next/image";
import ClinicIcon from "@/components/ClinicIcon";
import { productImageVersion } from "@/lib/product-images";
import { db } from "@/lib/db";
import { currentBranchId } from "@/lib/auth";
import { peso } from "@/lib/fmt";

export default async function Inventory({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const branchId = await currentBranchId();
  const products = await db.product.findMany({
    where: q ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }, { brand: { contains: q } }] } : {},
    include: { stocks: { where: { branchId } } }, orderBy: { name: "asc" },
  });
  const imageVersions = new Map(await Promise.all(products.map(async (p) => [p.id, await productImageVersion(p.id)] as const)));
  const value = products.reduce((a, p) => a + (p.stocks[0]?.qty ?? 0) * p.cost, 0);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Inventory</h1>
        <Link href="/inventory/new" className="btn">+ New product</Link>
      </div>
      <p className="text-sm text-slate-600">Stock value at cost (this branch): <b>{peso(value)}</b></p>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search" className="inp max-w-sm" /><button className="btn-ghost">Search</button></form>
      <div className="card"><table className="tbl">
        <thead><tr><th>Photo</th><th className="hidden md:table-cell">SKU</th><th>Name</th><th className="hidden md:table-cell">Category</th><th className="hidden md:table-cell">Cost</th><th>Price</th><th>Qty</th></tr></thead>
        <tbody>{products.map((p) => {
          const qty = p.stocks[0]?.qty ?? 0;
          return (
            <tr key={p.id} className={p.active ? "" : "opacity-50"}>
              <td><Link href={`/inventory/${p.id}`} aria-label={`View photo and details for ${p.name}`} className="flex h-14 w-16 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                {imageVersions.get(p.id) ? <Image src={`/api/product-images/${p.id}?v=${imageVersions.get(p.id)}`} alt={p.name} width={64} height={56} unoptimized className="h-full w-full object-contain" /> : <ClinicIcon name="inventory" className="h-5 w-5 text-slate-400" />}
              </Link></td>
              <td className="hidden md:table-cell">{p.sku}</td><td><Link className="text-sky-700 underline" href={`/inventory/${p.id}`}>{p.name}</Link><div className="text-xs text-slate-500 md:hidden">{p.sku}</div></td>
              <td className="hidden md:table-cell">{p.category}</td><td className="hidden md:table-cell">{peso(p.cost)}</td><td>{peso(p.price)}</td>
              <td className={p.category !== "SERVICE" && qty <= p.reorderAt ? "font-bold text-red-600" : ""}>{p.category === "SERVICE" ? "—" : qty}</td>
            </tr>);
        })}</tbody></table></div>
    </div>
  );
}
