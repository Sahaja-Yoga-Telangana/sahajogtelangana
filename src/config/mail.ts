import nodemailer from "nodemailer";
import Env from "./env";

export const transporter = nodemailer.createTransport({
  host: Env.SMTP_HOST,
  port: Number(Env.SMTP_PORT),
  secure: Env.SMTP_SECURE === "true",
  auth: {
    user: Env.SMTP_USER,
    pass: Env.SMTP_PASSWORD,
  },
});

// * Recipients for internal admin notifications (requests, registrations, etc.)
const DEFAULT_ADMIN_EMAILS = [
  "sahajogtelangana@gmail.com",
  "csemanish.official@gmail.com",
];

// * Resolve admin notification recipients from ADMIN_NOTIFICATION_EMAILS
// * (comma-separated), falling back to the default inboxes.
export const getAdminEmails = (): string[] => {
  const configured = (Env.ADMIN_NOTIFICATION_EMAILS || "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

  return configured.length > 0 ? configured : DEFAULT_ADMIN_EMAILS;
};

// * To send the email
export const sendEmail = async (
  to: string,
  subject: string,
  html: string
): Promise<string | null> => {
  const info = await transporter.sendMail({
    from: Env.EMAIL_FROM,
    to: to,
    subject: subject,
    html: html,
  });

  return info?.messageId;
};

// * To notify the admin team. Best-effort: never throws, logs on failure so
// * the originating request is not blocked by an email outage.
export const sendAdminNotification = async (
  subject: string,
  html: string
): Promise<string | null> => {
  try {
    const info = await transporter.sendMail({
      from: Env.EMAIL_FROM,
      to: getAdminEmails().join(", "),
      subject: subject,
      html: html,
    });

    return info?.messageId ?? null;
  } catch (error) {
    console.error(`Failed to send admin notification "${subject}":`, error);
    return null;
  }
};
