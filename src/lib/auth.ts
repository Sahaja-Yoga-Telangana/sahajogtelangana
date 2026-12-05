import { getServerSession } from "next-auth";
import { authOptions, CustomSession, CustomUser } from "@/app/api/auth/[...nextauth]/options";
import { connect } from "@/database/mongo.config";
import { User } from "@/models/User";
import { headers } from "next/headers";
import { decode } from "next-auth/jwt";
import jwt from "jsonwebtoken";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeEmail(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

export function exactEmailMatch(value?: string | null) {
  return new RegExp(`^${escapeRegex(String(value || "").trim())}$`, "i");
}

export async function getRequiredSession() {
  let tokenStr: string | null = null;
  try {
    const reqHeaders = headers();
    const authHeader = reqHeaders.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      tokenStr = authHeader.substring(7);
    }
  } catch (error) {
    // Suppress console/headers error when context isn't a request handler (e.g. build time static pages)
  }

  let session: CustomSession | null = null;

  if (tokenStr) {
    try {
      // 1. Try decoding with NextAuth JWE decode helper
      const decoded = await decode({
        token: tokenStr,
        secret: process.env.NEXTAUTH_SECRET!,
      });
      if (decoded) {
        // JWT callback stores user data nested as token.user = { id, name, email, role }
        const nestedUser = (decoded as any).user as Record<string, any> | undefined;
        const resolvedEmail = nestedUser?.email || decoded.email;
        const resolvedId = nestedUser?.id || (decoded as any).id || null;
        // Never fall back to decoded.sub — it holds the raw provider account ID
        // (e.g. a Google numeric ID) which is NOT a valid Mongo ObjectId.
        if (resolvedEmail) {
          session = {
            user: {
              id: resolvedId ? String(resolvedId) : null,
              name: (nestedUser?.name || decoded.name || null) as string | null,
              email: String(resolvedEmail),
              role: (nestedUser?.role || (decoded as any).role || "User") as string,
              avatar: (nestedUser?.avatar || decoded.picture || null) as string | null,
            },
            expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          };
        }
      }
    } catch (error) {
      // Suppress, try simple JWT fallback
    }

    // 2. Try verifying with jsonwebtoken verify for custom mobile tokens
    if (!session) {
      try {
        const decoded = verifyMobileToken(tokenStr);
        if (decoded && decoded.email) {
          session = {
            user: {
              id: decoded.id,
              name: decoded.name || null,
              email: decoded.email,
              role: decoded.role || "User",
              avatar: null,
            },
            expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          };
        }
      } catch (error) {
        // Suppress
      }
    }
  }

  if (!session) {
    session = (await getServerSession(authOptions)) as CustomSession | null;
  }

  if (!session?.user?.email) {
    return session;
  }

  const normalizedEmail = normalizeEmail(session.user.email);
  session.user.email = normalizedEmail;

  await connect();
  const user = (await User.findOne(
    { email: exactEmailMatch(normalizedEmail) },
    { _id: 1, role: 1, name: 1, email: 1 }
  ).lean()) as any;

  if (user) {
    session.user.id = String(user._id);
    session.user.role = user.role || "User";
    session.user.email = user.email || normalizedEmail;
    if (!session.user.name && user.name) {
      session.user.name = user.name;
    }
  } else {
    // The role in a cookie or app token is only a snapshot (app tokens last 30 days): never trust it
    // for an account that no longer exists, or a deleted admin would keep admin access.
    console.warn("[auth] getRequiredSession: no DB user found for email, defaulting role to User:", normalizedEmail);
    session.user.role = "User";
  }

  return session;
}

export async function requireAdminSession() {
  const session = await getRequiredSession();
  if (!session || session.user?.role !== "Admin") {
    return null;
  }

  return session;
}

// ============================================================
// Mobile JWT Auth Helpers
// ============================================================

// Never fall back to a guessable secret in production: anyone could forge an admin token.
function jwtSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") throw new Error("NEXTAUTH_SECRET is not set");
  return "dev-only-secret";
}
const JWT_EXPIRY = "30d";

export function signMobileToken(payload: { id: string; email: string; name?: string | null; role: string }): string {
  return jwt.sign(payload, jwtSecret(), { expiresIn: JWT_EXPIRY });
}

export function verifyMobileToken(token: string): { id: string; email: string; name?: string; role: string } | null {
  try {
    return jwt.verify(token, jwtSecret()) as any;
  } catch {
    return null;
  }
}

/**
 * Get authenticated user from either NextAuth session cookie OR mobile Bearer token.
 * Returns null if neither is valid.
 */
export async function getSessionFromRequest(request: Request): Promise<{ id: string; email: string; name?: string; role: string } | null> {
  // Try cookie-based session first (web)
  const session = await getRequiredSession();
  if (session?.user?.email && session.user.id) {
    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name || undefined,
      role: session.user.role || "User",
    };
  }

  // Try Bearer token (mobile)
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const decoded = verifyMobileToken(token);
    if (decoded) return decoded;
  }

  return null;
}
