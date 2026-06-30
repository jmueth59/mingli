import { pageMetadata } from "@/lib/seo";
import { IntroGate } from "./intro-gate";

export const metadata = pageMetadata("intro");

export default function IntroPage() {
  return <IntroGate />;
}
