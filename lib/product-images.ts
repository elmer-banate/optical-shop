import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const PRODUCT_IMAGE_LIMIT = 2 * 1024 * 1024;
export class ImageValidationError extends Error {}
const directory = path.join(process.cwd(), "uploads", "products");

function imagePath(id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Invalid product.");
  return path.join(directory, `${id}.image`);
}

export function imageContentType(data: Buffer) {
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (data.length >= 3 && data[0] === 255 && data[1] === 216 && data[2] === 255) return "image/jpeg";
  if (data.length >= 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function productImageVersion(id: number) {
  try {
    return String((await stat(imagePath(id))).mtimeMs);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function readProductImage(id: number) {
  try {
    return await readFile(imagePath(id));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function saveProductImage(id: number, file: File) {
  const destination = imagePath(id);
  if (!file.size || file.size > PRODUCT_IMAGE_LIMIT) throw new ImageValidationError("Choose an image no larger than 2 MB.");
  const data = Buffer.from(await file.arrayBuffer());
  const type = imageContentType(data);
  if (!type || type !== file.type) throw new ImageValidationError("Choose a valid JPEG, PNG, or WebP image.");
  await mkdir(directory, { recursive: true });
  const temporary = path.join(directory, `${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, data, { flag: "wx", mode: 0o600 });
    await rename(temporary, destination);
  } finally {
    await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}
