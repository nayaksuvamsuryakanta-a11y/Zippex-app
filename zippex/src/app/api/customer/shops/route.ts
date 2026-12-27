import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pinCode = searchParams.get("pinCode")?.trim();
  if (!pinCode) return jsonError("PIN code is required.", 400);

  // Customers see ONLY approved shops for the given PIN code.
  const shops = await prisma.shop.findMany({
    where: { pinCode, status: "approved" },
    orderBy: [{ isOpen: "desc" }, { name: "asc" }],
    include: { _count: { select: { menuItems: true } } },
  });

  return ok({
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      address: s.address,
      imageUrl: s.imageUrl,
      isOpen: s.isOpen,
      itemCount: s._count.menuItems,
    })),
  });
}
