import { connection } from "next/server";
import Storefront from "@/components/Storefront";

export default async function Home() {
  await connection();
  return <Storefront configured={Boolean(process.env.GEMINI_API_KEY?.trim())} />;
}
