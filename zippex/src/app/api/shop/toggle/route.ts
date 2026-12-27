import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { getShopForOwner } from "@/lib/shop";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const shop = await getShopForOwner(session.id);
  if (!shop) return jsonError("Shop not found.", 404);
  if (shop.status !== "approved") {
    return jsonError("Your shop must be approved before going online.", 400);
  }

  const body = await readJson<{ isOpen?: boolean }>(req);
  const nextOpen =
    typeof body?.isOpen === "boolean" ? body.isOpen : !shop.isOpen;

  const updated = await prisma.shop.update({
    where: { id: shop.id },
    data: { isOpen: nextOpen },
  });

  return ok({ isOpen: updated.isOpen });
}
