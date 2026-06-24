import ZiweiClient from "./ziwei-client";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("ziwei");

export default function ZiweiPage() {
  return <ZiweiClient />;
}
