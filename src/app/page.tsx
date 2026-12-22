import { pageMetadata } from "@/lib/seo";
import { LandingClient } from "./landing-client";

export const metadata = pageMetadata("intro");

export default function HomeLandingPage() {
  return <LandingClient />;
}
