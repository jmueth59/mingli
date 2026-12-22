import { pageMetadata } from "@/lib/seo";
import TermsClient from "./terms-client";

export const metadata = pageMetadata("terms");

export default function TermsPage() {
  return <TermsClient />;
}
