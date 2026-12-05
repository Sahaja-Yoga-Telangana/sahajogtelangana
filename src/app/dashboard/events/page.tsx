import { redirect } from "next/navigation";
import Link from "next/link";
import YogiDashboardShell from "@/components/YogiDashboardShell";
import EventsManager from "@/components/events/EventsManager";
import { canCreateEvents, getEventActor } from "@/lib/eventAccess";

export const dynamic = "force-dynamic";

export default async function DashboardEventsPage() {
  const actor = await getEventActor();

  if (!actor) {
    redirect("/login?callbackUrl=/dashboard/events");
  }

  const allowed = canCreateEvents(actor.role);

  return (
    <YogiDashboardShell memberName={actor.name || "Sahaja Yogi"} userRole={actor.role} activeKey="manage-events">
      {allowed ? (
        <EventsManager scope="mine" />
      ) : (
        <section className="admin-card p-6 md:p-8">
          <h1 className="text-2xl font-semibold text-[color:var(--ink)]">Events are created by volunteers and admins</h1>
          <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
            You can still propose an event and the admin team will review it.
          </p>
          <Link href="/dashboard/request-event" className="btn btn-primary mt-5 inline-flex">
            Request an event
          </Link>
        </section>
      )}
    </YogiDashboardShell>
  );
}
