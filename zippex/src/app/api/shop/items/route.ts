import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { getShopForOwner } from "@/lib/shop";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const shop = await getShopForOwner(session.id);
  if (!shop) return jsonError("Shop not found.", 404);

  const items = await prisma.menuItem.findMany({
    where: { shopId: shop.id },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return ok({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const shop = await getShopForOwner(session.id);
  if (!shop) return jsonError("Shop not found.", 404);

  const body = await readJson<{
    name?: string;
    description?: string;
    price?: number;
    imageUrl?: string;
    category?: string;
  }>(req);

  const name = body?.name?.trim();
  const price = Number(body?.price);
  if (!name) return jsonError("Item name is required.", 400);
  if (!Number.isFinite(price) || price < 0) {
    return jsonError("Enter a valid price.", 400);
  }

  const item = await prisma.menuItem.create({
    data: {
      shopId: shop.id,
      name,
      description: body?.description?.trim() || null,
      price: Math.round(price),
      imageUrl: body?.imageUrl?.trim() || null,
      category: body?.category?.trim() || null,
    },
  });

  return ok({ item }, 201);
}
