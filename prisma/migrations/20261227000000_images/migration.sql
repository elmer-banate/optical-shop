CREATE TABLE "ProductImage" (
    "productId" INTEGER NOT NULL PRIMARY KEY,
    "data" BLOB NOT NULL,
    "version" TEXT NOT NULL,
    CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
