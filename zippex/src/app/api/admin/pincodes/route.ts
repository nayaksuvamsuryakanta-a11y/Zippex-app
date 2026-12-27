import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const [pincodes, counts] = await Promise.all([
    prisma.pinCode.findMany({ orderBy: { code: "asc" } }),
    prisma.shop.groupBy({
      by: ["pinCode"],
      _count: { _all: true },
    }),
  ]);
  const countByPin = new Map(counts.map((c) => [c.pinCode, c._count._all]));

  return ok({
    pincodes: pincodes.map((p) => ({
      id: p.id,
      code: p.code,
      city: p.city,
      isActive: p.isActive,
      shopCount: countByPin.get(p.code) ?? 0,
    })),
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const body = await readJson<{ code?: string; city?: string }>(req);
  const code = body?.code?.trim();
  const city = body?.city?.trim();
  if (!code || !/^\d{6}$/.test(code)) return jsonError("Invalid PIN code.", 400);
  if (!city) return jsonError("City is required.", 400);

  const existing = await prisma.pinCode.findUnique({ where: { code } });
  if (existing) return jsonError("PIN code already exists.", 409);

  const pin = await prisma.pinCode.create({
    data: { code, city, isActive: true },
  });
  return ok({ pin }, 201);
}
