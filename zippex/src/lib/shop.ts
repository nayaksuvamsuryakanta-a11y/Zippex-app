import { prisma } from "@/lib/db";

/** The shop owned by a shop-role user (first shop if multiple). */
export async function getShopForOwner(userId: string) {
  return prisma.shop.findFirst({
    where: { ownerUserId: userId },
    orderBy: { createdAt: "asc" },
  });
}
