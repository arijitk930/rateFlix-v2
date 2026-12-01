import { NextResponse, type NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const ACCESS = "rf_at";
const REFRESH = "rf_rt";

/** Pages that only make sense when signed in. */
const PROTECTED = ["/watchlist", "/feed", "/settings"];

/** Read a JWT's exp without verifying it (the API verifies; we only decide whether to refresh). */
function isExpiringSoon(token: string | undefined): boolean {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp !== "number" || payload.exp * 1000 - Date.now() < 30_000;
  } catch {
    return true;
  }
}

/**
 * Before a page renders: if the access token is missing or about to expire
 * but a refresh token exists, refresh once here, so the page (and the first
 * client requests) start with a valid session instead of a 401 round-trip.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const refreshToken = request.cookies.get(REFRESH)?.value;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!refreshToken) {
    if (isProtected) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname + search);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }

  if (!isExpiringSoon(request.cookies.get(ACCESS)?.value)) return NextResponse.next();

  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: {
        cookie: `${REFRESH}=${refreshToken}`,
        "user-agent": request.headers.get("user-agent") ?? "",
      },
      cache: "no-store",
    });
    const setCookies = res.headers.getSetCookie();

    if (!res.ok) {
      // Session is gone: clear cookies; protected pages go to login.
      const response = isProtected
        ? NextResponse.redirect(
            new URL(`/login?next=${encodeURIComponent(pathname + search)}`, request.url),
          )
        : NextResponse.next();
      response.cookies.delete(ACCESS);
      response.cookies.delete(REFRESH);
      return response;
    }

    // Pass the fresh cookies to this render and back to the browser.
    const fresh = new Map<string, string>();
    for (const line of setCookies) {
      const [pair] = line.split(";");
      const index = pair!.indexOf("=");
      fresh.set(pair!.slice(0, index), pair!.slice(index + 1));
    }
    const headers = new Headers(request.headers);
    const merged = new Map(request.cookies.getAll().map((c) => [c.name, c.value]));
    for (const [name, value] of fresh) merged.set(name, value);
    headers.set("cookie", [...merged].map(([n, v]) => `${n}=${v}`).join("; "));

    const response = NextResponse.next({ request: { headers } });
    for (const line of setCookies) response.headers.append("set-cookie", line);
    return response;
  } catch {
    // API unreachable: render anyway; client requests will retry.
    return NextResponse.next();
  }
}

export const config = {
  // Pages only: skip API proxying, Next internals and static files.
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)",
  ],
};
