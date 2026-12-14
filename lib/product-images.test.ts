import assert from "node:assert/strict";
import { unlink } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { ImageValidationError, imageContentType, PRODUCT_IMAGE_LIMIT, productImageVersion, readProductImage, saveProductImage } from "./product-images";

test("detects allowed image signatures and rejects SVG and arbitrary content", () => {
  assert.equal(imageContentType(Buffer.from([255, 216, 255, 224])), "image/jpeg");
  assert.equal(imageContentType(Buffer.from("RIFF0000WEBP", "ascii")), "image/webp");
  assert.equal(imageContentType(Buffer.from("<svg></svg>")), null);
  assert.equal(imageContentType(Buffer.from("not an image")), null);
});

test("validates uploads, persists and replaces a local image without touching product data", async () => {
  const id = Date.now();
  assert.equal(await productImageVersion(id), null);
  assert.equal(await readProductImage(id), null);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7l8AAAAASUVORK5CYII=", "base64");
  const file = new File([png], "photo.png", { type: "image/png" });
  await assert.rejects(saveProductImage(0, file), /Invalid product/);
  await assert.rejects(saveProductImage(id, new File([], "empty.png", { type: "image/png" })), ImageValidationError);
  await assert.rejects(saveProductImage(id, new File([new Uint8Array(PRODUCT_IMAGE_LIMIT + 1)], "large.png", { type: "image/png" })), ImageValidationError);
  await assert.rejects(saveProductImage(id, new File(["<svg></svg>"], "fake.png", { type: "image/png" })), ImageValidationError);
  await assert.rejects(saveProductImage(id, new File([png], "wrong.jpg", { type: "image/jpeg" })), ImageValidationError);
  let created = false;
  try {
    await saveProductImage(id, file);
    created = true;
    assert.deepEqual(await readProductImage(id), png);
    assert.ok(await productImageVersion(id));
    await saveProductImage(id, new File([png], "../../outside.png", { type: "image/png" }));
    assert.deepEqual(await readProductImage(id), png);
    await assert.rejects(saveProductImage(id, new File(["bad"], "bad.png", { type: "image/png" })), ImageValidationError);
    assert.deepEqual(await readProductImage(id), png);
  } finally {
    if (created) await unlink(path.join(process.cwd(), "uploads", "products", `${id}.image`));
  }
});
