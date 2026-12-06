"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, ShoppingBasket, Trash2, Truck, X } from "lucide-react";
import { cartTotals, DELIVERY_FEE_PAISE, FREE_DELIVERY_PAISE, formatMoney, setQuantity, type Cart } from "@/lib/cart";
import { productById } from "@/lib/catalogue";
import ProductImage from "./ProductImage";
import Quantity from "./Quantity";
import { updateCart } from "./cart-store";

export default function Basket({ cart, notice, onClose }: {cart: Cart; notice: string; onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [receipt, setReceipt] = useState<ReturnType<typeof cartTotals> | null>(null);
  const totals = cartTotals(cart);

  useLayoutEffect(() => {
    const opener = document.activeElement;
    const element = dialog.current;
    const before = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = before;
      const target = opener instanceof HTMLElement && opener.isConnected && opener !== document.body && !opener.matches(":disabled")
        ? opener
        : document.getElementById("basket-trigger");
      target?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => { if (receipt) heading.current?.focus(); }, [receipt]);

  function checkout() {
    updateCart((current) => {
      const order = cartTotals(current);
      if (order.itemCount) setReceipt(order);
      return {};
    });
  }

  return <dialog className="basket-drawer" ref={dialog} aria-labelledby="basket-heading"
    onCancel={onClose} onClick={(event) => { if (event.target === dialog.current) onClose(); }}>
    <div className="drawer-inner">
      <header className="drawer-head">
        <div><div className="eyebrow">DEMO STORE</div><h2 id="basket-heading" tabIndex={-1} ref={heading}>{receipt ? "Order confirmed" : "Your basket"}</h2></div>
        <button className="circle-button" aria-label="Close basket" onClick={onClose}><X size={20}/></button>
      </header>
      {receipt ? <div className="basket-empty">
        <span className="empty-icon"><Check size={36}/></span><h3>Your demo order is in.</h3>
        <p>{receipt.itemCount} {receipt.itemCount === 1 ? "pack" : "packs"} · {formatMoney(receipt.totalPaise)} including delivery.</p>
        <p>This was a simulated checkout. No payment was taken and no delivery will be made.</p>
        <button className="primary" onClick={onClose}>Continue shopping <ArrowRight size={16}/></button>
      </div> : !totals.itemCount ? <div className="basket-empty">
        <span className="empty-icon"><ShoppingBasket size={36}/></span><h3>Your basket is empty</h3>
        <p>Add groceries from the market or start with a recipe.</p>
        <button className="primary" onClick={onClose}>Keep browsing <ArrowRight size={16}/></button>
      </div> : <>
        <div className="drawer-lines">
          {notice && <p className="recipe-added" role="status"><Check size={17}/>{notice}</p>}
          {Object.entries(cart).map(([id, quantity]) => {
            const product = productById.get(id);
            if (!product) return null;
            return <div className="cart-line" key={id}>
              <div className="cart-picture" data-category={product.category}><ProductImage product={product} size={84}/></div>
              <div className="line-details"><h3>{product.name}</h3><p>{product.packSize} · {formatMoney(product.pricePaise)} each</p>
                <Quantity product={product} quantity={quantity} change={(delta) => updateCart(current => setQuantity(current, id, (current[id] ?? 0) + delta))}/>
              </div>
              <div className="line-end"><strong>{formatMoney(product.pricePaise * quantity)}</strong>
                <button aria-label={"Remove " + product.name} onClick={() => updateCart(current => setQuantity(current, id, 0))}><Trash2 size={16}/></button>
              </div>
            </div>;
          })}
        </div>
        <div className="basket-summary">
          <p className="delivery-note"><Truck size={18}/> {formatMoney(DELIVERY_FEE_PAISE)} delivery below {formatMoney(FREE_DELIVERY_PAISE)}. Free from {formatMoney(FREE_DELIVERY_PAISE)}.</p>
          <dl><div><dt>Subtotal</dt><dd>{formatMoney(totals.subtotalPaise)}</dd></div><div><dt>Delivery fee</dt><dd>{totals.deliveryPaise ? formatMoney(totals.deliveryPaise) : "Free"}</dd></div><div className="grand-total"><dt>Total</dt><dd>{formatMoney(totals.totalPaise)}</dd></div></dl>
          <button className="primary checkout" onClick={checkout}>Place demo order <ArrowRight size={17}/></button>
          <p className="checkout-note">Simulated checkout · No payment required</p>
        </div>
      </>}
    </div>
  </dialog>;
}
