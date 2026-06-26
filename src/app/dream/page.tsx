import { pageMetadata } from "@/lib/seo";
import { DreamClient } from "./dream-client";

export const metadata = pageMetadata("dream");

export default function DreamPage() {
  return <DreamClient />;
}
