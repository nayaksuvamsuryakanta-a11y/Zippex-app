import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user) return jsonError("Not authenticated.", 401);

  return ok({
    id: user.id,
    mobile: user.mobile,
    name: user.name,
    role: user.role,
    activePinCode: user.activePinCode,
    deliveryAddress: user.deliveryAddress,
    villageSahi: user.villageSahi,
    landmark: user.landmark,
    driverId: session.driverId ?? null,
  });
}
