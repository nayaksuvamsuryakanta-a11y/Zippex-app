import { copyFile } from "node:fs/promises";

const target = process.argv[2];
const source =
  target === "postgres"
    ? "prisma/schema.postgres.prisma"
    : "prisma/schema.sqlite.prisma";

if (!["sqlite", "postgres"].includes(target)) {
  console.error("Usage: node scripts/switch-prisma-schema.mjs <sqlite|postgres>");
  process.exit(1);
}

await copyFile(source, "prisma/schema.prisma");
console.log(`Copied ${source} to prisma/schema.prisma`);
