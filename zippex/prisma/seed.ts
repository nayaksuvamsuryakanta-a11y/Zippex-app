import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const img = (seed: string) => `https://picsum.photos/seed/${seed}/400/300`;

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_PROD_SEED !== "true"
  ) {
    throw new Error(
      "Refusing to run destructive seed in NODE_ENV=production. Set ALLOW_PROD_SEED=true to override."
    );
  }

  console.log("Seeding Zippex (Aul, Kendrapara, Odisha) database...");

  // Wipe existing data (respecting FK order)
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.otpCode.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.user.deleteMany();
  await prisma.pinCode.deleteMany();
  await prisma.platformSetting.deleteMany();

  // ---- Platform settings ----
  await prisma.platformSetting.create({
    data: {
      id: "default",
      commissionPct: 10,
      defaultDeliveryFee: 25,
      upiVpaId: process.env.UPI_VPA_ID || "zippex.aul@upi",
      upiPayeeName: process.env.UPI_PAYEE_NAME || "Zippex Aul",
    },
  });

  // ---- PIN codes (Kendrapara District, Odisha) ----
  await prisma.pinCode.createMany({
    data: [
      { code: "754219", city: "Aul, Kendrapara, Odisha", isActive: true },
      { code: "754213", city: "Pattamundai, Kendrapara", isActive: true },
      { code: "754211", city: "Kendrapara Town", isActive: true },
      { code: "754220", city: "Aul Rural / No Shops Yet", isActive: true },
    ],
  });

  // ---- Users ----
  await prisma.user.create({
    data: { mobile: "9999999999", name: "Zippex Admin (Aul)", role: "admin" },
  });

  await prisma.user.create({
    data: {
      mobile: "9876543210",
      name: "Rahul Mohanty",
      role: "customer",
      activePinCode: "754219",
      villageSahi: "Balisahi",
      landmark: "Aul Bus Stand",
      deliveryAddress:
        "Ward 4, Balisahi, Near Aul Bus Stand, Block: Aul, Dist: Kendrapara, Odisha - 754219",
    },
  });
  await prisma.user.create({
    data: {
      mobile: "9876543211",
      name: "Priya Dash",
      role: "customer",
      activePinCode: "754213",
      deliveryAddress:
        "College Road, Near Pattamundai Market, Pattamundai, Kendrapara, Odisha - 754213",
    },
  });

  const ownerKirana = await prisma.user.create({
    data: { mobile: "9000000001", name: "Sarat Jena", role: "shop" },
  });
  const ownerVegFish = await prisma.user.create({
    data: { mobile: "9000000002", name: "Bijay Rout", role: "shop" },
  });
  const ownerPending = await prisma.user.create({
    data: { mobile: "9000000003", name: "Deepak Swain", role: "shop" },
  });
  const ownerBlocked = await prisma.user.create({
    data: { mobile: "9000000004", name: "Mohan Panda", role: "shop" },
  });
  const ownerPattamundai = await prisma.user.create({
    data: { mobile: "9000000005", name: "Subhasmita Parida", role: "shop" },
  });
  const ownerSweets = await prisma.user.create({
    data: { mobile: "9000000006", name: "Kailash Behera", role: "shop" },
  });

  // ---- Shops ----
  const aulKirana = await prisma.shop.create({
    data: {
      ownerUserId: ownerKirana.id,
      name: "Aul Daily Kirana & General Store",
      mobile: "9110000001",
      address: "Main Road, Near Aul Bus Stand, Aul, Kendrapara, Odisha 754219",
      pinCode: "754219",
      fssaiNumber: "21024001000101",
      status: "approved",
      isOpen: true,
      imageUrl: img("aulkirana"),
    },
  });

  const maaTarini = await prisma.shop.create({
    data: {
      ownerUserId: ownerVegFish.id,
      name: "Maa Tarini Fresh Vegetables & Fish",
      mobile: "9110000002",
      address: "Aul Hat Area, Patkura Road, Aul, Kendrapara, Odisha 754219",
      pinCode: "754219",
      fssaiNumber: "21024001000102",
      status: "approved",
      isOpen: true,
      imageUrl: img("maatarini"),
    },
  });

  const aulSweets = await prisma.shop.create({
    data: {
      ownerUserId: ownerSweets.id,
      name: "Aul Sweets & Dairy",
      mobile: "9110000006",
      address: "Balisahi, Aul, Kendrapara, Odisha 754219",
      pinCode: "754219",
      fssaiNumber: "21024001000103",
      status: "approved",
      isOpen: false,
      imageUrl: img("aulsweets"),
    },
  });

  const pattamundaiMart = await prisma.shop.create({
    data: {
      ownerUserId: ownerPattamundai.id,
      name: "Pattamundai Mart",
      mobile: "9110000005",
      address:
        "Near Pattamundai Bus Stand, Main Road, Pattamundai, Kendrapara, Odisha 754213",
      pinCode: "754213",
      fssaiNumber: "21024002000105",
      status: "approved",
      isOpen: true,
      imageUrl: img("pattamundaimart"),
    },
  });

  await prisma.shop.create({
    data: {
      ownerUserId: ownerPending.id,
      name: "Aul Stationery & Snacks",
      mobile: "9110000003",
      address: "College Road, Near Aul College, Aul, Kendrapara, Odisha 754219",
      pinCode: "754219",
      fssaiNumber: "21024001000104",
      status: "pending",
      isOpen: false,
      imageUrl: img("aulstationery"),
    },
  });

  await prisma.shop.create({
    data: {
      ownerUserId: ownerBlocked.id,
      name: "Bypass Road Store",
      mobile: "9110000004",
      address: "Bypass Road, Near Petrol Pump, Aul, Kendrapara, Odisha 754219",
      pinCode: "754219",
      fssaiNumber: "21024001000106",
      status: "blocked",
      isOpen: false,
      imageUrl: img("bypassstore"),
    },
  });

  // ---- Menu items ----
  const kiranaItems = [
    { name: "Usuna / Boiled Rice (1kg)", description: "Daily Odisha boiled rice", price: 48, category: "କିରାଣା / Kirana", image: "rice" },
    { name: "Whole Wheat Atta (1kg)", description: "Chakki fresh atta", price: 46, category: "କିରାଣା / Kirana", image: "atta" },
    { name: "Arhar / Toor Dal (500g)", description: "Unpolished yellow dal", price: 85, category: "କିରାଣା / Kirana", image: "dal" },
    { name: "Mustard Oil (500ml)", description: "Pure kachi ghani sorisa tela", price: 95, category: "କିରାଣା / Kirana", image: "oil" },
    { name: "Cuttack Mixture / Chanachur (200g)", description: "Spicy crispy Odia chanachur", price: 45, category: "ଜଳଖିଆ / Snacks", image: "chanachur" },
    { name: "Marie / Glucose Biscuits (Pack)", description: "Tea-time family pack", price: 20, category: "ଜଳଖିଆ / Snacks", image: "biscuits" },
    { name: "Bath Soap (Pack of 2)", description: "Fresh moisturizing soap bars", price: 64, category: "ଗୃହୋପକରଣ / Household", image: "soap" },
    { name: "Detergent Powder (500g)", description: "Strong stain-removal wash powder", price: 58, category: "ଗୃହୋପକରଣ / Household", image: "detergent" },
    { name: "Cold Drink (750ml)", description: "Chilled soft drink bottle", price: 42, category: "ପାନୀୟ / Beverages", image: "cola", out: true },
  ];
  for (const it of kiranaItems) {
    await prisma.menuItem.create({
      data: {
        shopId: aulKirana.id,
        name: it.name,
        description: it.description,
        price: it.price,
        category: it.category,
        imageUrl: img(it.image),
        isOutOfStock: it.out ?? false,
      },
    });
  }

  const vegFishItems = [
    { name: "Fresh Rohu Fish (500g)", description: "Cleaned river rohu cuts (ରୁଇ ମାଛ)", price: 140, category: "ମାଛ / Fish", image: "fish" },
    { name: "Farm Fresh Eggs (6 pcs)", description: "Desi style brown/white eggs", price: 42, category: "ମାଛ / Fish", image: "eggs" },
    { name: "Potato / Alu (1kg)", description: "Fresh local market potatoes", price: 28, category: "ପରିବା / Vegetables", image: "potato" },
    { name: "Onion / Piyaja (1kg)", description: "Red cooking onions", price: 40, category: "ପରିବା / Vegetables", image: "onion" },
    { name: "Tomato / Bilati (500g)", description: "Ripe farm tomatoes", price: 25, category: "ପରିବା / Vegetables", image: "tomato" },
    { name: "Green Chili / Kancha Lanka (100g)", description: "Spicy fresh green chilies", price: 15, category: "ପରିବା / Vegetables", image: "chili" },
    { name: "Leafy Greens / Saga (1 bunch)", description: "Fresh morning kosala / palanga saga", price: 15, category: "ପରିବା / Vegetables", image: "greens" },
  ];
  for (const it of vegFishItems) {
    await prisma.menuItem.create({
      data: {
        shopId: maaTarini.id,
        name: it.name,
        description: it.description,
        price: it.price,
        category: it.category,
        imageUrl: img(it.image),
      },
    });
  }

  const sweetItems = [
    { name: "Chhena Poda (250g)", description: "Freshly baked caramelized Odia chhena poda", price: 110, category: "ମିଠା / Sweets", image: "chhenapoda" },
    { name: "Pahala Rasagola (4 pcs)", description: "Soft warm sugar-syrup rasagola", price: 60, category: "ମିଠା / Sweets", image: "rasagola" },
    { name: "OMFED Milk (500ml)", description: "Toned fresh milk pouch", price: 27, category: "ଦୁଧ / Dairy", image: "milk" },
    { name: "Fresh Paneer / Chhena (200g)", description: "Soft homemade-style paneer", price: 80, category: "ଦୁଧ / Dairy", image: "paneer" },
    { name: "Thick Curd / Dahi (400g)", description: "Creamy fresh dahi cup", price: 38, category: "ଦୁଧ / Dairy", image: "curd" },
  ];
  for (const it of sweetItems) {
    await prisma.menuItem.create({
      data: {
        shopId: aulSweets.id,
        name: it.name,
        description: it.description,
        price: it.price,
        category: it.category,
        imageUrl: img(it.image),
      },
    });
  }

  const pattamundaiItems = [
    { name: "Basmati Rice (1kg)", description: "Long grain aromatic rice", price: 115, category: "କିରାଣା / Kirana", image: "basmati" },
    { name: "Milk Pouch (1L)", description: "Full cream fresh milk", price: 54, category: "ଦୁଧ / Dairy", image: "pmilk" },
    { name: "Salted Chanachur (400g)", description: "Family pack crunchy mixture", price: 85, category: "ଜଳଖିଆ / Snacks", image: "pchanachur" },
    { name: "Washing Soap Bar (2 pcs)", description: "Everyday laundry bar", price: 36, category: "ଗୃହୋପକରଣ / Household", image: "psoap" },
  ];
  for (const it of pattamundaiItems) {
    await prisma.menuItem.create({
      data: {
        shopId: pattamundaiMart.id,
        name: it.name,
        description: it.description,
        price: it.price,
        category: it.category,
        imageUrl: img(it.image),
      },
    });
  }

  // ---- Drivers (linked to driver-role Users for OTP login, OD-29 Kendrapara RTO) ----
  const driverSeed = [
    { name: "Bibhuti Nayak", mobile: "9880000001", vehicleNumber: "OD-29-A-4512", isAvailable: true },
    { name: "Santosh Behera", mobile: "9880000002", vehicleNumber: "OD-29-B-7821", isAvailable: true },
    { name: "Manoj Sahoo", mobile: "9880000003", vehicleNumber: "OD-29-C-3309", isAvailable: false },
  ];
  for (const d of driverSeed) {
    const driverUser = await prisma.user.create({
      data: { mobile: d.mobile, name: d.name, role: "driver" },
    });
    await prisma.driver.create({
      data: {
        userId: driverUser.id,
        name: d.name,
        mobile: d.mobile,
        vehicleNumber: d.vehicleNumber,
        isAvailable: d.isAvailable,
      },
    });
  }

  console.log("Seed complete (Aul, Kendrapara, Odisha)!");
  console.log("  Admin   : 9999999999");
  console.log("  Customer: 9876543210 (Aul 754219) / 9876543211 (Pattamundai 754213)");
  console.log("  Shop    : 9000000001 (Aul Daily Kirana, Open) / 9000000002 (Maa Tarini Veg & Fish, Open) / 9000000006 (Aul Sweets & Dairy, Closed)");
  console.log("  Pending : 9000000003 (Aul Stationery & Snacks) | Blocked: 9000000004 (Bypass Road Store)");
  console.log("  Zone    : 9000000005 (Pattamundai Mart, 754213)");
  console.log("  Driver  : 9880000001 (Bibhuti Nayak, OD-29-A-4512, online) / 9880000002 (Santosh Behera, OD-29-B-7821, online) / 9880000003 (Manoj Sahoo, OD-29-C-3309, offline)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
