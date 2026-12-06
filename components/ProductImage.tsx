"use client";

import Image from "next/image";
import { useState } from "react";
import { FALLBACK_IMAGE, type Product } from "@/lib/catalogue";

export default function ProductImage({ product, size = 300 }: { product: Product; size?: number }) {
  const [failedPath, setFailedPath] = useState("");
  return <Image
    src={failedPath === product.image ? FALLBACK_IMAGE : product.image}
    width={size} height={size} alt="" unoptimized
    onError={() => setFailedPath(product.image)}
  />;
}
