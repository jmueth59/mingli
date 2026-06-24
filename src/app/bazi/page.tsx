import { BaziClient } from "./bazi-client";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("bazi");

export default function BaziPage() {
  return <BaziClient />;
}
