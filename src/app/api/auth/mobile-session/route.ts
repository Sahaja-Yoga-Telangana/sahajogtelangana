import { NextRequest, NextResponse } from "next/server";
import { getToken, encode } from "next-auth/jwt";
import { connect } from "@/database/mongo.config";
import { User } from "@/models/User";
import { exactEmailMatch, normalizeEmail } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token) {
      return NextResponse.json(
        { success: false, message: "No active session." },
        { status: 401 }
      );
    }

    const tokenUser = (token.user || {}) as Record<string, any>;
    const rawEmail = tokenUser.email || token.email;
    const normalizedEmail = normalizeEmail(rawEmail);

    let resolvedUser = {
      id: String(tokenUser.id || token.id || token.sub || ""),
      name: tokenUser.name || token.name || null,
      email: normalizedEmail || rawEmail || null,
      role: tokenUser.role || (token as any).role || "User",
      avatar: tokenUser.avatar || token.picture || null,
    };

    if (normalizedEmail) {
      await connect();
      const dbUser = (await User.findOne(
        { email: exactEmailMatch(normalizedEmail) },
        { _id: 1, name: 1, email: 1, role: 1, avtar: 1 }
      ).lean()) as any;
      if (dbUser) {
        resolvedUser = {
          id: String(dbUser._id),
          name: dbUser.name || resolvedUser.name,
          email: dbUser.email || normalizedEmail,
          role: dbUser.role || "User",
          avatar: dbUser.avtar || resolvedUser.avatar,
        };
      }
    }

    // Re-encode token matching signature as NextAuth with live user role
    const encodedToken = await encode({
      token: {
        ...token,
        id: resolvedUser.id,
        email: resolvedUser.email,
        role: resolvedUser.role,
        user: resolvedUser,
      },
      secret: process.env.NEXTAUTH_SECRET!,
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return NextResponse.json(
      {
        success: true,
        token: encodedToken,
        user: resolvedUser,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Mobile session error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}
