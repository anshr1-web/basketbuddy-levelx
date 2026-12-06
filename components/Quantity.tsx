import { Minus, Plus } from "lucide-react";
import { type Product } from "@/lib/catalogue";

export default function Quantity({ product, quantity, change }: {
  product: Product; quantity: number; change: (delta: number) => void;
}) {
  return quantity ? (
    <div className="quantity" aria-label={product.name + " quantity"}>
      <button type="button" aria-label={"Decrease " + product.name} onClick={() => change(-1)}><Minus size={15}/></button>
      <span aria-live="polite">{quantity}</span>
      <button type="button" aria-label={"Increase " + product.name} disabled={quantity >= product.stock} onClick={() => change(1)}><Plus size={15}/></button>
    </div>
  ) : (
    <button className="add-product" type="button" disabled={!product.stock} aria-label={"Add " + product.name} onClick={() => change(1)}>
      {product.stock ? <>Add <Plus size={15}/></> : "Sold out"}
    </button>
  );
}
