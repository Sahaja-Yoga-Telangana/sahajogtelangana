import { AppNotification } from "@/models/AppNotification";
import { User } from "@/models/User";

export type NotifyUserParams = {
  userId: string;
  type:
    | "mentorship_request"
    | "mentorship_accepted"
    | "mentorship_declined"
    | "event_reminder"
    | "announcement"
    | "system";
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

export function isValidExpoPushToken(token: unknown): token is string {
  if (typeof token !== "string") return false;
  return /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token.trim());
}

/**
 * Persists an in-app notification for the user and attempts delivery via Expo Push API
 * if the user has registered device push tokens. Failures are logged and swallowed so they
 * never break the calling mutation.
 */
export async function notifyUser(params: NotifyUserParams): Promise<void> {
  try {
    await AppNotification.create({
      userId: params.userId,
      type: params.type,
      title: String(params.title || "").slice(0, 140),
      body: String(params.body || "").slice(0, 400),
      data: params.data || {},
      read: false,
    });
  } catch (err) {
    console.warn("Could not store AppNotification:", err);
  }

  try {
    const user = (await User.findById(params.userId, { expoPushTokens: 1 }).lean()) as {
      expoPushTokens?: string[];
    } | null;

    const tokens = (user?.expoPushTokens || []).filter(isValidExpoPushToken);
    if (tokens.length === 0) return;

    const messages = tokens.map((to) => ({
      to,
      sound: "default",
      title: params.title,
      body: params.body,
      data: { ...(params.data || {}), type: params.type },
    }));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));
  } catch (err) {
    console.warn("Expo push delivery skipped:", err);
  }
}
