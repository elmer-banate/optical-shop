import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { imageContentType, readProductImage } from "@/lib/product-images";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return new Response(null, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0 || !(await db.product.findUnique({ where: { id }, select: { id: true } }))) return new Response(null, { status: 404 });
  const data = await readProductImage(id);
  const type = data && imageContentType(data);
  if (!data || !type) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
