import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/security";
import { getCreditStatus } from "@/lib/payment/credits";
import { SubscriptionClient } from "./subscription-client";

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const params = await searchParams;
  const status = await getCreditStatus(user.id);

  return <SubscriptionClient
    paymentSuccess={params?.status === "success"}
    initialStatus={{
      ...status,
      creditsExpiresAt: status.creditsExpiresAt?.toISOString() || null,
      subscriptionCurrentPeriodEnd: status.subscriptionCurrentPeriodEnd?.toISOString() || null,
    }}
  />;
}
