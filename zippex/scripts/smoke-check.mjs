import { PrismaClient } from "@prisma/client";

const base = process.env.ZIPPEX_BASE_URL || "http://localhost:3000";
const prisma = new PrismaClient();
const createdOrders = [];

async function request(path, options = {}, cookie) {
  const headers = new Headers(options.headers || {});
  if (cookie) headers.set("cookie", cookie);
  const res = await fetch(base + path, { ...options, headers });
  let body = null;
  try { body = await res.json(); } catch {}
  return { status: res.status, body, headers: res.headers };
}

async function login(mobile) {
  const sent = await request("/api/auth/send-otp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mobile }),
  });
  if (sent.status !== 200) throw new Error(`OTP send failed (${sent.status})`);
  const verified = await request("/api/auth/verify-otp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mobile, code: "123456" }),
  });
  if (verified.status !== 200) throw new Error(`OTP verify failed (${verified.status})`);
  const cookie = verified.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error("Session cookie missing");
  return cookie;
}

async function getOpenShopAndItem(cookie) {
  await request("/api/customer/pincode", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pinCode: "754219" }),
  }, cookie);
  const shops = await request("/api/customer/shops?pinCode=754219", {}, cookie);
  const shop = shops.body.shops?.find((item) => item.isOpen);
  if (!shop) throw new Error("No open 754219 shop");
  const menu = await request(`/api/customer/shops/${shop.id}`, {}, cookie);
  const item = menu.body.items?.find((entry) => !entry.isOutOfStock);
  if (!item) throw new Error("No stocked menu item");
  return { shop, item };
}

async function checkout(cookie, shop, item, paymentType) {
  const res = await request("/api/customer/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      shopId: shop.id,
      items: [{ menuItemId: item.id, quantity: 1 }],
      deliveryAddress: "Ward 4, Balisahi, Near Aul Bus Stand, Block: Aul, Dist: Kendrapara, Odisha - 754219",
      villageSahi: "Balisahi",
      landmark: "Aul Bus Stand",
      paymentType,
    }),
  }, cookie);
  if (res.status !== 201) throw new Error(`${paymentType} checkout failed (${res.status})`);
  createdOrders.push(res.body.order.id);
  return res.body;
}

try {
  await prisma.otpCode.deleteMany({ where: { mobile: "9876543211" } });
  await request("/api/auth/send-otp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mobile: "9876543211" }),
  });
  const cooldown = await request("/api/auth/send-otp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mobile: "9876543211" }),
  });
  console.log("OTP cooldown:", cooldown.status);

  await prisma.otpCode.deleteMany({ where: { mobile: "9876543210" } });
  const customer = await login("9876543210");
  const empty = await request("/api/customer/shops?pinCode=754220", {}, customer);
  console.log("754220 empty shops:", empty.status, empty.body.shops?.length);

  const { shop, item } = await getOpenShopAndItem(customer);
  const cod = await checkout(customer, shop, item, "COD");
  console.log("COD:", cod.order.id, cod.order.paymentType, cod.order.paymentStatus);

  const upi = await checkout(customer, shop, item, "UPI");
  console.log("UPI:", upi.order.id, upi.order.paymentType, upi.order.paymentStatus, Boolean(upi.order.upiIntentUrl), Boolean(upi.order.upiQrDataUrl));
  const confirmed = await request(`/api/customer/orders/${upi.order.id}/payment`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ upiTxnRef: "SMOKE-UPI-UTR", confirmPaid: true }),
  }, customer);
  console.log("UPI confirm:", confirmed.status, confirmed.body);
} finally {
  for (const id of createdOrders) {
    await prisma.orderItem.deleteMany({ where: { orderId: id } });
    await prisma.order.deleteMany({ where: { id } });
  }
  await prisma.otpCode.deleteMany({
    where: { mobile: { in: ["9876543210", "9876543211"] } },
  });
  await prisma.user.deleteMany({
    where: { mobile: "9876543212", role: "customer" },
  });
  await prisma.$disconnect();
}
