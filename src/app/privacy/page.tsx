import { pageMetadata } from "@/lib/seo";
import PrivacyClient from "./privacy-client";

export const metadata = pageMetadata("privacy");

export default function PrivacyPage() {
  return <PrivacyClient />;
}
