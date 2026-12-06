import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BasketBuddy · Groceries for what you want to cook",
  description: "Shop Indian groceries and turn a recipe into a basket. A LevelX workshop demo by Ansh Raj, Alliance University.",
  authors: [{ name: "Ansh Raj, Alliance University" }],
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN"><body>{children}</body></html>;
}
