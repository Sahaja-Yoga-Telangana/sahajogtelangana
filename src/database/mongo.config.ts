import mongoose from "mongoose";

export function connect() {
  if (mongoose.connection.readyState >= 1) {
    return Promise.resolve(mongoose.connection);
  }

  const uri = process.env.MONGO_URL!;
  const isLocalNoTls =
    /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(uri) &&
    !/[?&](tls|ssl)=true/i.test(uri);

  return mongoose
    .connect(uri, isLocalNoTls ? {} : { tls: true, ssl: true })
    .then((connection) => {
      console.log("Database connected successfully");
      return connection;
    })
    .catch((err) => {
      console.log("The DB error is", err);
      // Fire out-of-band Sentry HTTP event directly (no mongoose/nodemailer imports so client bundles stay clean)
      if (typeof window === "undefined") {
        const dsn = (process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || "").trim();
        if (dsn) {
          import("@/lib/monitoringCore")
            .then(({ parseSentryDsn, shortHash }) => {
              const parsed = parseSentryDsn(dsn);
              if (!parsed) return;
              const eventId = `${shortHash(String(Date.now()))}${shortHash(String(Math.random()))}`;
              const header = JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString(), dsn });
              const itemHeader = JSON.stringify({ type: "event" });
              const eventBody = JSON.stringify({
                event_id: eventId,
                timestamp: Date.now() / 1000,
                platform: "node",
                level: "fatal",
                environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "production",
                fingerprint: ["mongo-connect-failed"],
                message: { formatted: "MongoDB connection failed" },
                tags: { source: "api", category: "db", route: "mongo.connect" },
                extra: { message: err?.message || String(err) },
              });
              return fetch(parsed.envelopeUrl, {
                method: "POST",
                headers: {
                  "Content-Type": "application/x-sentry-envelope",
                  "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=sadhak-monitor/1.0`,
                },
                body: `${header}\n${itemHeader}\n${eventBody}`,
              });
            })
            .catch(() => {});
        }
      }
      throw err;
    });
}
