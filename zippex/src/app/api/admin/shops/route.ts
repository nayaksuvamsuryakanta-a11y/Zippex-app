import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const shops = await prisma.shop.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { mobile: true, name: true } },
      _count: { select: { menuItems: true } },
    },
  });

  return ok({
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      mobile: s.mobile,
      address: s.address,
      pinCode: s.pinCode,
      fssaiNumber: s.fssaiNumber,
      status: s.status,
      isOpen: s.isOpen,
      imageUrl: s.imageUrl,
      ownerName: s.owner.name,
      ownerMobile: s.owner.mobile,
      itemCount: s._count.menuItems,
      createdAt: s.createdAt,
    })),
  });
}
