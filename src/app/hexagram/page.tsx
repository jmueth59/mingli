import HexagramClient from "./hexagram-client";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("hexagram");

export default function HexagramPage() {
  return <HexagramClient />;
}
