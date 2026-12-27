import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "zippex-dev-secret-change-me"
);

async function roleOf(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get("zippex_token")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return (payload.role as string) ?? null;
  } catch {
    return null;
  }
}

const ROUTE_ROLES: Array<[string, string]> = [
  ["/customer", "customer"],
  ["/shop", "shop"],
  ["/admin", "admin"],
  ["/driver", "driver"],
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const rule = ROUTE_ROLES.find(
    ([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
  if (!rule) return NextResponse.next();

  const [, requiredRole] = rule;
  const role = await roleOf(req);

  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (role !== requiredRole) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/customer/:path*",
    "/shop/:path*",
    "/admin/:path*",
    "/driver/:path*",
  ],
};
