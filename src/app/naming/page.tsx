import { NamingClient } from "./naming-client";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("naming");

export default function NamingPage() {
  return <NamingClient />;
}
