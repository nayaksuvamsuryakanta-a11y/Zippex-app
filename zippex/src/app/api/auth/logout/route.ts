import { setSessionCookie } from "@/lib/auth";
import { ok } from "@/lib/http";
import { NextResponse } from "next/server";

export async function POST() {
  const res = ok({ success: true });
  await setSessionCookie(res as NextResponse, null);
  return res;
}
