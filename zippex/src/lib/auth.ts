import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE = "zippex_token";

export type SessionUser = {
  id: string;
  mobile: string;
  role: string; // customer | shop | admin | driver
  name: string | null;
  driverId?: string | null;
};

function secretKey() {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "zippex-dev-secret-change-me"
  );
}

export async function signSession(user: SessionUser): Promise<string> {
  return await new SignJWT({
    id: user.id,
    mobile: user.mobile,
    role: user.role,
    name: user.name,
    driverId: user.driverId ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifyToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return {
      id: payload.id as string,
      mobile: payload.mobile as string,
      role: payload.role as string,
      name: (payload.name as string) ?? null,
      driverId: (payload.driverId as string) ?? null,
    };
  } catch {
    return null;
  }
}

/** Read + verify the session from the request cookie. */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** Attach (or clear) the session cookie on a NextResponse. */
export async function setSessionCookie(
  res: NextResponse,
  user: SessionUser | null
) {
  if (user) {
    const token = await signSession(user);
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } else {
    res.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  }
}

export const ROLES = ["customer", "shop", "admin", "driver"] as const;
