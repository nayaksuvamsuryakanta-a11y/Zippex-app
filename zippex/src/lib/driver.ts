import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";

/** Resolve the Driver record linked to a driver-role session user. */
export async function getDriverForSession(session: SessionUser) {
  if (session.driverId) {
    const byId = await prisma.driver.findUnique({
      where: { id: session.driverId },
    });
    if (byId) return byId;
  }
  const byUser = await prisma.driver.findUnique({
    where: { userId: session.id },
  });
  if (byUser) return byUser;

  return prisma.driver.findUnique({
    where: { mobile: session.mobile },
  });
}
