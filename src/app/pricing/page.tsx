import { pageMetadata } from "@/lib/seo";
import { PricingClient } from "./pricing-client";

export const metadata = pageMetadata("pricing");

export default function PricingPage() {
  return <PricingClient />;
}
