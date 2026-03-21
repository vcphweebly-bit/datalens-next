import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";
import type { AppUser } from "@/lib/auth-config";

function decodeSession(value: string): AppUser | null {
  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as AppUser;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const rawSession = request.cookies.get(SESSION_COOKIE)?.value;
  const session = rawSession ? decodeSession(rawSession) : null;
  const { pathname } = request.nextUrl;

  if ((pathname.startsWith("/app") || pathname.startsWith("/admin")) && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin") && session?.role !== "Admin") {
    return NextResponse.redirect(new URL("/app", request.url));
  }

  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL(session.role === "Admin" ? "/admin" : "/app", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/login"],
};
