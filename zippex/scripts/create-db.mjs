// Applies the initial Prisma migration DDL to the local SQLite database.
// Used here because the sandbox blocks Prisma's schema-engine binary from
// spawning (EPERM on piped stdio); the query engine (Node-API) runs in-process.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { PrismaClient } from "@prisma/client";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlPath = join(
  __dirname,
  "..",
  "prisma",
  "migrations",
  "20260101000000_init",
  "migration.sql"
);

const sql = readFileSync(sqlPath, "utf8");

const statements = sql
  .split("\n")
  .filter((l) => !l.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

const prisma = new PrismaClient();

async function main() {
  for (const stmt of statements) {
    await prisma.$executeRawUnsafe(stmt);
  }
  console.log(`Applied ${statements.length} statements from migration.sql`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
