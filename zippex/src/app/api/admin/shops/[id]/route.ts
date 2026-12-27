import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";

const VALID_STATUS = ["pending", "approved", "rejected", "blocked"];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const { id } = await params;
  const shop = await prisma.shop.findUnique({ where: { id } });
  if (!shop) return jsonError("Shop not found.", 404);

  const body = await readJson<{ status?: string; isOpen?: boolean }>(req);
  const data: Record<string, unknown> = {};

  if (body?.status !== undefined) {
    const status = body.status;
    if (!VALID_STATUS.includes(status)) return jsonError("Invalid status.", 400);
    data.status = status;
    // A rejected/blocked shop can never be open.
    if (status === "rejected" || status === "blocked") data.isOpen = false;
  }
  if (typeof body?.isOpen === "boolean") data.isOpen = body.isOpen;

  const updated = await prisma.shop.update({ where: { id }, data });
  return ok({
    id: updated.id,
    status: updated.status,
    isOpen: updated.isOpen,
  });
}
