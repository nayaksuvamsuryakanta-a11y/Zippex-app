import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";

export async function GET() {
  const pins = await prisma.pinCode.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
  });
  return ok({ pincodes: pins });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const body = await readJson<{ pinCode?: string }>(req);
  const pinCode = body?.pinCode?.trim();
  if (!pinCode || !/^\d{6}$/.test(pinCode)) {
    return jsonError("Enter a valid 6-digit PIN code.", 400);
  }

  // Only allow switching to a PIN code that is active in the platform.
  const pin = await prisma.pinCode.findUnique({ where: { code: pinCode } });
  if (!pin || !pin.isActive) {
    return jsonError("This PIN code is not serviceable.", 400);
  }

  const user = await prisma.user.update({
    where: { id: session.id },
    data: { activePinCode: pinCode },
  });

  return ok({ activePinCode: user.activePinCode });
}
