import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const shop = await prisma.shop.findUnique({
    where: { id },
    include: { menuItems: { orderBy: [{ category: "asc" }, { name: "asc" }] } },
  });

  if (!shop || shop.status !== "approved") {
    return jsonError("Shop not found or unavailable.", 404);
  }

  return ok({
    id: shop.id,
    name: shop.name,
    address: shop.address,
    pinCode: shop.pinCode,
    isOpen: shop.isOpen,
    imageUrl: shop.imageUrl,
    items: shop.menuItems.map((i) => ({
      id: i.id,
      name: i.name,
      description: i.description,
      price: i.price,
      imageUrl: i.imageUrl,
      category: i.category,
      isOutOfStock: i.isOutOfStock,
    })),
  });
}
