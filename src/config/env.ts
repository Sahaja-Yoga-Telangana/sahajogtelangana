class Env {
  static SMTP_HOST: string = (process.env.SMTP_HOST || "").trim();
  static SMTP_PORT: string = (process.env.SMTP_PORT || "").trim();
  static SMTP_USER: string = (process.env.SMTP_USER || process.env.EMAIL_USER || "").trim();
  static SMTP_PASSWORD: string = (process.env.SMTP_PASSWORD || process.env.EMAIL_PASSWORD || "").trim();
  static SMTP_SECURE: string = (process.env.SMTP_SECURE || "").trim();
  static EMAIL_FROM: string = (process.env.EMAIL_FROM || process.env.SMTP_USER || process.env.EMAIL_USER || "").trim();
  static ADMIN_NOTIFICATION_EMAILS: string = process.env.ADMIN_NOTIFICATION_EMAILS!;
  static ALERT_EMAIL: string = (process.env.ALERT_EMAIL || "sahajogtelangana@gmail.com").trim();
  static SENTRY_DSN: string = (process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || "").trim();
  static CRON_SECRET: string = (process.env.CRON_SECRET || "").trim();
  static SECRET_KEY: string = process.env.NEXTAUTH_SECRET!;
  static APP_URL: string = process.env.APP_URL!;
}

export default Env;
