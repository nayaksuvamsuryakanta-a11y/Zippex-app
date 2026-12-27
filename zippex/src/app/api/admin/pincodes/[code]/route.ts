import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";

async function findPin(codeOrId: string) {
  return prisma.pinCode.findFirst({
    where: { OR: [{ code: codeOrId }, { id: codeOrId }] },
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const { code } = await params;
  const existing = await findPin(code);
  if (!existing) return jsonError("PIN code not found.", 404);

  const body = await readJson<{ isActive?: boolean; city?: string }>(req);
  const data: { isActive?: boolean; city?: string } = {};

  if (typeof body?.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body?.city === "string") {
    const city = body.city.trim();
    if (!city) return jsonError("City cannot be empty.", 400);
    data.city = city;
  }

  if (Object.keys(data).length === 0) {
    return jsonError("No valid fields provided.", 400);
  }

  const pin = await prisma.pinCode.update({
    where: { id: existing.id },
    data,
  });

  return ok({ pin });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const { code } = await params;
  const existing = await findPin(code);
  if (!existing) return jsonError("PIN code not found.", 404);

  const shopCount = await prisma.shop.count({
    where: { pinCode: existing.code },
  });
  if (shopCount > 0) {
    return jsonError(
      `Cannot delete PIN ${existing.code} because ${shopCount} shop(s) use it. Deactivate it instead.`,
      409
    );
  }

  await prisma.pinCode.delete({ where: { id: existing.id } });
  return ok({ success: true, deletedCode: existing.code });
}
