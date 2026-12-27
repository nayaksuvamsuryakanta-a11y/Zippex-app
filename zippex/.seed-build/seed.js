"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const img = (seed) => `https://picsum.photos/seed/${seed}/400/300`;
async function main() {
    console.log("Seeding Zippex database...");
    // Wipe existing data (respecting FK order)
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.menuItem.deleteMany();
    await prisma.shop.deleteMany();
    await prisma.otpCode.deleteMany();
    await prisma.user.deleteMany();
    await prisma.pinCode.deleteMany();
    await prisma.driver.deleteMany();
    await prisma.platformSetting.deleteMany();
    // ---- Platform settings ----
    await prisma.platformSetting.create({
        data: { id: "default", commissionPct: 10, defaultDeliveryFee: 25 },
    });
    // ---- PIN codes ----
    await prisma.pinCode.createMany({
        data: [
            { code: "110001", city: "New Delhi", isActive: true },
            { code: "400001", city: "Mumbai", isActive: true },
            { code: "999999", city: "Nowhere", isActive: true },
        ],
    });
    // ---- Users ----
    const admin = await prisma.user.create({
        data: { mobile: "9999999999", name: "Zippex Admin", role: "admin" },
    });
    const customer1 = await prisma.user.create({
        data: {
            mobile: "9876543210",
            name: "Rahul Sharma",
            role: "customer",
            activePinCode: "110001",
            deliveryAddress: "12B, Green Park, New Delhi - 110001",
        },
    });
    const customer2 = await prisma.user.create({
        data: {
            mobile: "9876543211",
            name: "Priya Patel",
            role: "customer",
            activePinCode: "400001",
            deliveryAddress: "7, Marine Drive, Mumbai - 400001",
        },
    });
    const ownerFresh = await prisma.user.create({
        data: { mobile: "9000000001", name: "Amit Grover", role: "shop" },
    });
    const ownerSpice = await prisma.user.create({
        data: { mobile: "9000000002", name: "Sana Khan", role: "shop" },
    });
    const ownerPending = await prisma.user.create({
        data: { mobile: "9000000003", name: "Ravi Iyer", role: "shop" },
    });
    const ownerBlocked = await prisma.user.create({
        data: { mobile: "9000000004", name: "Mohan Das", role: "shop" },
    });
    const ownerMetro = await prisma.user.create({
        data: { mobile: "9000000005", name: "Neha Singh", role: "shop" },
    });
    // ---- Shops ----
    const freshMart = await prisma.shop.create({
        data: {
            ownerUserId: ownerFresh.id,
            name: "FreshMart Grocery",
            mobile: "9110000001",
            address: "Shop 4, Main Market, New Delhi",
            pinCode: "110001",
            fssaiNumber: "FSSAI-DL-110001-001",
            status: "approved",
            isOpen: true,
            imageUrl: img("freshmart"),
        },
    });
    const spiceHub = await prisma.shop.create({
        data: {
            ownerUserId: ownerSpice.id,
            name: "SpiceHub Supermart",
            mobile: "9110000002",
            address: "22, Central Avenue, New Delhi",
            pinCode: "110001",
            fssaiNumber: "FSSAI-DL-110001-002",
            status: "approved",
            isOpen: false,
            imageUrl: img("spicehub"),
        },
    });
    const metroMart = await prisma.shop.create({
        data: {
            ownerUserId: ownerMetro.id,
            name: "MetroMart Foods",
            mobile: "9110000005",
            address: "88, Linking Road, Mumbai",
            pinCode: "400001",
            fssaiNumber: "FSSAI-MH-400001-005",
            status: "approved",
            isOpen: true,
            imageUrl: img("metromart"),
        },
    });
    await prisma.shop.create({
        data: {
            ownerUserId: ownerPending.id,
            name: "Corner Dairy & Snacks",
            mobile: "9110000003",
            address: "9, Lane 3, New Delhi",
            pinCode: "110001",
            fssaiNumber: "FSSAI-DL-110001-003",
            status: "pending",
            isOpen: false,
            imageUrl: img("cornerdairy"),
        },
    });
    await prisma.shop.create({
        data: {
            ownerUserId: ownerBlocked.id,
            name: "Blocked Bazaar",
            mobile: "9110000004",
            address: "55, Old Colony, New Delhi",
            pinCode: "110001",
            fssaiNumber: "FSSAI-DL-110001-004",
            status: "blocked",
            isOpen: false,
            imageUrl: img("blockedbazaar"),
        },
    });
    // ---- Menu items ----
    const freshItems = [
        { name: "Amul Milk (1L)", description: "Full cream milk, 1 litre pouch", price: 30, category: "Dairy", image: "milk" },
        { name: "Whole Wheat Bread", description: "400g loaf, baked fresh daily", price: 40, category: "Bakery", image: "bread" },
        { name: "Fresh Eggs (6 pcs)", description: "Farm fresh brown eggs", price: 48, category: "Dairy", image: "eggs" },
        { name: "Basmati Rice (1kg)", description: "Premium long grain basmati", price: 120, category: "Grains", image: "rice" },
        { name: "Tomatoes (500g)", description: "Ripe, locally sourced", price: 25, category: "Vegetables", image: "tomato" },
        { name: "Bananas (Dozen)", description: "Sweet yellow bananas", price: 60, category: "Fruits", image: "banana" },
        { name: "Coca-Cola (750ml)", description: "Chilled soft drink bottle", price: 40, category: "Beverages", image: "cola" },
        { name: "Potato Chips (Large)", description: "Salted kettle chips, 150g", price: 50, category: "Snacks", image: "chips", out: true },
    ];
    for (const it of freshItems) {
        await prisma.menuItem.create({
            data: {
                shopId: freshMart.id,
                name: it.name,
                description: it.description,
                price: it.price,
                category: it.category,
                imageUrl: img(it.image),
                isOutOfStock: it.out ?? false,
            },
        });
    }
    const spiceItems = [
        { name: "Turmeric Powder (100g)", description: "Pure haldi powder", price: 35, category: "Spices", image: "turmeric" },
        { name: "Garam Masala (100g)", description: "Aromatic whole-spice blend", price: 90, category: "Spices", image: "garam" },
        { name: "Chilli Powder (100g)", description: "Hot red chilli powder", price: 45, category: "Spices", image: "chilli" },
    ];
    for (const it of spiceItems) {
        await prisma.menuItem.create({
            data: {
                shopId: spiceHub.id,
                name: it.name,
                description: it.description,
                price: it.price,
                category: it.category,
                imageUrl: img(it.image),
            },
        });
    }
    const metroItems = [
        { name: "Paneer (200g)", description: "Soft fresh paneer", price: 85, category: "Dairy", image: "paneer" },
        { name: "Curd (400g)", description: "Thick set curd", price: 40, category: "Dairy", image: "curd" },
        { name: "Green Tea (25 bags)", description: "Refreshing green tea", price: 150, category: "Beverages", image: "greentea" },
        { name: "Instant Noodles (Pack)", description: "Masala noodles, 70g", price: 25, category: "Snacks", image: "noodles" },
    ];
    for (const it of metroItems) {
        await prisma.menuItem.create({
            data: {
                shopId: metroMart.id,
                name: it.name,
                description: it.description,
                price: it.price,
                category: it.category,
                imageUrl: img(it.image),
            },
        });
    }
    // ---- Drivers ----
    await prisma.driver.createMany({
        data: [
            { name: "Ramesh Yadav", mobile: "9880000001", vehicleNumber: "DL-01-AB-1234", isAvailable: true },
            { name: "Suresh Kumar", mobile: "9880000002", vehicleNumber: "DL-02-CD-5678", isAvailable: true },
            { name: "Anil Verma", mobile: "9880000003", vehicleNumber: "MH-01-EF-9012", isAvailable: false },
        ],
    });
    console.log("Seed complete!");
    console.log("  Admin   : 9999999999");
    console.log("  Customer: 9876543210 (110001) / 9876543211 (400001)");
    console.log("  Shop    : 9000000001 (FreshMart) / 9000000002 (SpiceHub, closed)");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
