import { redirect } from "next/navigation";
import YogiDashboardShell from "@/components/YogiDashboardShell";
import PaymentsManager from "@/components/payments/PaymentsManager";
import { canCreateEvents, getEventActor } from "@/lib/eventAccess";

export const dynamic = "force-dynamic";

export default async function DashboardPaymentsPage() {
  const actor = await getEventActor();
  if (!actor) redirect("/login?callbackUrl=/dashboard/payments");
  if (!canCreateEvents(actor.role)) redirect("/dashboard");

  return (
    <YogiDashboardShell memberName={actor.name || "Sahaja Yogi"} userRole={actor.role} activeKey="payments">
      <PaymentsManager />
    </YogiDashboardShell>
  );
}
