import { getSession, signSession, SESSION_COOKIE } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { getShopForOwner } from "@/lib/shop";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const shop = await getShopForOwner(session.id);
  if (!shop) return ok({ shop: null });

  return ok({
    shop: {
      id: shop.id,
      name: shop.name,
      mobile: shop.mobile,
      address: shop.address,
      pinCode: shop.pinCode,
      fssaiNumber: shop.fssaiNumber,
      status: shop.status,
      isOpen: shop.isOpen,
      imageUrl: shop.imageUrl,
    },
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const body = await readJson<{
    name?: string;
    mobile?: string;
    address?: string;
    pinCode?: string;
    fssaiNumber?: string;
  }>(req);

  const name = body?.name?.trim();
  const mobile = body?.mobile?.trim();
  const address = body?.address?.trim();
  const pinCode = body?.pinCode?.trim();
  const fssaiNumber = body?.fssaiNumber?.trim();

  if (!name || !mobile || !address || !pinCode || !fssaiNumber) {
    return jsonError("All shop fields are required.", 400);
  }
  if (!/^\d{6}$/.test(pinCode)) return jsonError("Invalid PIN code.", 400);
  if (!/^[6-9]\d{9}$/.test(mobile)) return jsonError("Invalid mobile.", 400);

  const existing = await getShopForOwner(session.id);
  if (existing) return jsonError("You already have a shop.", 409);

  const shop = await prisma.shop.create({
    data: {
      ownerUserId: session.id,
      name,
      mobile,
      address,
      pinCode,
      fssaiNumber,
      status: "pending",
      isOpen: false,
    },
  });

  // If the logged-in user was a customer, upgrade them to a shop owner.
  let roleChanged = false;
  if (session.role !== "shop") {
    await prisma.user.update({
      where: { id: session.id },
      data: { role: "shop" },
    });
    roleChanged = true;
  }

  const res = ok({
    shop: { id: shop.id, name: shop.name, status: shop.status },
    message: "Shop registered. It will be visible once the admin approves it.",
  });

  if (roleChanged) {
    const token = await signSession({
      id: session.id,
      mobile: session.mobile,
      role: "shop",
      name: session.name,
    });
    (res as NextResponse).cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return res;
}
