import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { getShopForOwner } from "@/lib/shop";

async function ownItem(userId: string, itemId: string) {
  const shop = await getShopForOwner(userId);
  if (!shop) return { shop: null, item: null };
  const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
  if (!item || item.shopId !== shop.id) return { shop, item: null };
  return { shop, item };
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  const { item } = await ownItem(session.id, id);
  if (!item) return jsonError("Item not found.", 404);

  const body = await readJson<{
    name?: string;
    description?: string;
    price?: number;
    imageUrl?: string;
    category?: string;
    isOutOfStock?: boolean;
  }>(req);

  const data: Record<string, unknown> = {};
  if (body?.name !== undefined) data.name = body.name.trim();
  if (body?.description !== undefined) data.description = body.description?.trim() || null;
  if (body?.price !== undefined) {
    const p = Number(body.price);
    if (!Number.isFinite(p) || p < 0) return jsonError("Invalid price.", 400);
    data.price = Math.round(p);
  }
  if (body?.imageUrl !== undefined) data.imageUrl = body.imageUrl?.trim() || null;
  if (body?.category !== undefined) data.category = body.category?.trim() || null;
  if (body?.isOutOfStock !== undefined) data.isOutOfStock = Boolean(body.isOutOfStock);

  const updated = await prisma.menuItem.update({
    where: { id },
    data,
  });

  return ok({ item: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  const { item } = await ownItem(session.id, id);
  if (!item) return jsonError("Item not found.", 404);

  await prisma.menuItem.delete({ where: { id } });
  return ok({ success: true });
}
