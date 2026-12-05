import { connect } from "@/database/mongo.config";
import { EventRegistration } from "@/models/EventRegistration";
import { Seeker } from "@/models/Seeker";
import { Center } from "@/models/Center";
import { CenterConnection } from "@/models/CenterConnection";
import { EventSubscription } from "@/models/EventSubscription";
import { Event } from "@/models/Event";

export type AdminAnalytics = {
  totalRegistrations: number;
  totalSeekers: number;
  totalCenters: number;
  totalSavedCenters: number;
  totalJoinedCenters: number;
  totalSubscriptions: number;
  upcomingEvents: number;
  conversionRate: number;
  registrationsByEvent: { label: string; count: number }[];
  seekersBySource: { label: string; count: number }[];
};

/** Shared by the website's admin analytics page and the app (GET /api/auth/admin/analytics). */
export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  await connect();

  const [
    totalRegistrations,
    totalSeekers,
    totalCenters,
    totalSavedCenters,
    totalJoinedCenters,
    totalSubscriptions,
    upcomingEvents,
    registrationsByEvent,
    seekersBySource,
  ] = await Promise.all([
    EventRegistration.countDocuments(),
    Seeker.countDocuments(),
    Center.countDocuments(),
    CenterConnection.countDocuments({ connectionType: "saved" }),
    CenterConnection.countDocuments({ connectionType: "joined" }),
    EventSubscription.countDocuments({ isActive: true }),
    Event.countDocuments({ date: { $gte: new Date() }, isActive: true }),
    EventRegistration.aggregate([
      { $group: { _id: "$eventTitle", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    Seeker.aggregate([
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    totalRegistrations,
    totalSeekers,
    totalCenters,
    totalSavedCenters,
    totalJoinedCenters,
    totalSubscriptions,
    upcomingEvents,
    conversionRate: totalSeekers > 0 ? Math.round((totalJoinedCenters / totalSeekers) * 100) : 0,
    registrationsByEvent: registrationsByEvent.map((e: any) => ({ label: String(e._id || "Unknown"), count: e.count })),
    seekersBySource: seekersBySource.map((e: any) => ({ label: String(e._id || "Unknown"), count: e.count })),
  };
}
