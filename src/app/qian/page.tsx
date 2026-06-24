import { QianClient } from "./qian-client";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("qian");

export default function QianPage() {
  return <QianClient />;
}
