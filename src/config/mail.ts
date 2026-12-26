import nodemailer from "nodemailer";
import Env from "./env";

function resolveSmtpConfig() {
  const host = (process.env.SMTP_HOST || Env.SMTP_HOST || "").trim();
  const portRaw = (process.env.SMTP_PORT || Env.SMTP_PORT || "").trim();
  const port = Number(portRaw) || 587;
  // Prefer a matched (user, pass) pair so we never mix SMTP_USER with EMAIL_PASSWORD.
  const smtpUser = (process.env.SMTP_USER || "").trim();
  const smtpPass = (process.env.SMTP_PASSWORD || "").trim();
  const emailUser = (process.env.EMAIL_USER || "").trim();
  const emailPass = (process.env.EMAIL_PASSWORD || "").trim();
  const hasSmtpPair = Boolean(smtpUser && smtpPass);
  const hasEmailPair = Boolean(emailUser && emailPass);
  const user = hasSmtpPair ? smtpUser : hasEmailPair ? emailUser : (smtpUser || emailUser);
  const pass = hasSmtpPair ? smtpPass : hasEmailPair ? emailPass : (smtpPass || emailPass);
  const secureEnv = (process.env.SMTP_SECURE || Env.SMTP_SECURE || "").trim().toLowerCase();
  const secure = secureEnv === "true" ? true : secureEnv === "false" ? false : port === 465;
  const from = (process.env.EMAIL_FROM || Env.EMAIL_FROM || user).trim();
  const usingFallback = !hasSmtpPair && hasEmailPair;

  return { host, port, secure, user, pass, from, usingFallback };
}

export function getMailConfigStatus() {
  const cfg = resolveSmtpConfig();
  return {
    configured: Boolean(cfg.host && cfg.user && cfg.pass && cfg.from),
    hostSet: Boolean(cfg.host),
    userSet: Boolean(cfg.user),
    passSet: Boolean(cfg.pass),
    fromSet: Boolean(cfg.from),
    usingFallback: cfg.usingFallback,
    port: cfg.port,
    secure: cfg.secure,
  };
}

function buildTransporter() {
  const cfg = resolveSmtpConfig();
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

export const transporter = buildTransporter();

// * Recipients for internal admin notifications (requests, registrations, etc.)
const DEFAULT_ADMIN_EMAILS = [
  "sahajogtelangana@gmail.com",
  "csemanish.official@gmail.com",
];

// * Resolve admin notification recipients from ADMIN_NOTIFICATION_EMAILS
// * (comma-separated), falling back to the default inboxes.
export const getAdminEmails = (): string[] => {
  const configured = (process.env.ADMIN_NOTIFICATION_EMAILS || Env.ADMIN_NOTIFICATION_EMAILS || "")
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
  const cfg = resolveSmtpConfig();
  const client = buildTransporter();
  const info = await client.sendMail({
    from: cfg.from,
    to,
    subject,
    html,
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
    const messageId = await sendEmail(getAdminEmails().join(", "), subject, html);
    return messageId ?? null;
  } catch (error) {
    console.error(`Failed to send admin notification "${subject}":`, error);
    // Record failure into monitoring without risking recursion from alert emails.
    import("@/lib/monitoring")
      .then(({ recordServerError }) =>
        recordServerError(error, {
          category: "smtp",
          route: "mail:sendAdminNotification",
          title: `Failed to send admin notification: ${subject}`,
          skipAlertEmail: true,
        })
      )
      .catch(() => {});
    return null;
  }
};
