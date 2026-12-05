import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { CustomUser } from "./app/api/auth/[...nextauth]/options";
import { hasFeatureAccess, normalizeRole } from "@/lib/roles";

function matchesPrefix(pathname: string, routes: string[]) {
  return routes.some((route) => pathname === route || pathname.startsWith(route + "/"));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const publicPaths = ["/login", "/volunteer", "/seeker-registration", "/contact-us"];
  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  const token = await getToken({ req: request });

  // Protect all routes starting with /admin
  if (pathname.startsWith("/admin")) {
    if (!token) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Please login first to access this route",
          request.url
        )
      );
    }
    const user: CustomUser | null = token?.user as CustomUser;
    if (user?.role !== "Admin") {
      return NextResponse.redirect(
        new URL(
          "/login?error=You do not have permission to access this route.",
          request.url
        )
      );
    }
  }

  // Protect /tour-management (Volunteer + Admin only)
  if (pathname === "/tour-management" || pathname.startsWith("/tour-management/")) {
    if (!token) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Please login first to access this route",
          request.url
        )
      );
    }
    const user: CustomUser | null = token?.user as CustomUser;
    if (!hasFeatureAccess(user?.role)) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Only Volunteers and Admins can manage tour sessions.",
          request.url
        )
      );
    }
  }

  // Seeker-management routes require Volunteer/Admin; unauthorized users redirect safely to /centers.
  // Adding seekers (/add-seeker) is open to every signed-in user: see authOnlyRoutes below.
  const seekerRoutes = ["/seekers", "/dashboard/seeker-followups", "/dashboard/events"];
  if (matchesPrefix(pathname, seekerRoutes)) {
    if (!token) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Please login first to access this route",
          request.url
        )
      );
    }
    const user: CustomUser | null = token?.user as CustomUser;
    if (!hasFeatureAccess(user?.role)) {
      return NextResponse.redirect(new URL("/centers", request.url));
    }
    return NextResponse.next();
  }

  // Legacy /dashboard root requires feature access; ordinary logged-in users go to /profile
  if (pathname === "/dashboard") {
    if (!token) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Please login first to access this route",
          request.url
        )
      );
    }
    const user: CustomUser | null = token?.user as CustomUser;
    if (!hasFeatureAccess(user?.role)) {
      return NextResponse.redirect(new URL("/profile", request.url));
    }
    return NextResponse.next();
  }

  // Authenticated Sadhak routes (any logged-in role)
  const authOnlyRoutes = [
    "/add-seeker",
    "/dashboard/event-registrations",
    "/dashboard/request-event",
    "/dashboard/request-feature",
    "/profile/yuva-shakti",
  ];
  if (matchesPrefix(pathname, authOnlyRoutes)) {
    if (!token) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Please login first to access this route",
          request.url
        )
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
