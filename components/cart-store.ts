"use client";

import { useMemo, useSyncExternalStore } from "react";
import { CART_STORAGE_KEY, readCart, type Cart } from "@/lib/cart";

const changeEvent = "basketbuddy:cart-change";
let memorySnapshot: string | null = null;
let memoryOnly = false;

function snapshot() {
  if (memoryOnly) return memorySnapshot;
  try {
    return window.localStorage.getItem(CART_STORAGE_KEY);
  } catch {
    return memorySnapshot;
  }
}

function subscribe(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.storageArea === window.localStorage && (event.key === CART_STORAGE_KEY || event.key === null)) listener();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, listener);
  };
}

function emptySnapshot() { return null; }

export function useCart() {
  const raw = useSyncExternalStore(subscribe, snapshot, emptySnapshot);
  return useMemo(() => readCart(raw), [raw]);
}

export function updateCart(change: (current: Cart) => Cart) {
  const next = change(readCart(snapshot()));
  memorySnapshot = JSON.stringify(next);
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, memorySnapshot);
    memoryOnly = false;
  } catch {
    memoryOnly = true;
  }
  window.dispatchEvent(new Event(changeEvent));
  return next;
}
