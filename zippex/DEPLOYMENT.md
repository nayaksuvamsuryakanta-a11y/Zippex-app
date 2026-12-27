# Zippex Deployment

## Local SQLite (recommended for this machine)

1. Copy `.env.example` to `.env` and keep `DATABASE_URL="file:./dev.db"`.
2. Run `npm run db:use:sqlite`.
3. Run `npx prisma generate`, `npx prisma db push`, and `npm run db:seed`.
4. Run `npm run dev`.

`prisma/schema.prisma` is the active schema. `prisma/schema.sqlite.prisma` is the local SQLite reference schema.

## PostgreSQL

Docker is optional. When Docker is available:

```powershell
docker compose up -d postgres
```

Set `DATABASE_URL="postgresql://zippex:zippex@localhost:5432/zippex?schema=public"` and generate/push with:

```powershell
npm run db:use:postgres
npx prisma generate --schema prisma/schema.postgres.prisma
npx prisma db push --schema prisma/schema.postgres.prisma
npm run db:seed
```

`prisma/schema.postgres.prisma` is PostgreSQL-ready and should be kept separate from the local SQLite active schema. Switching to PostgreSQL changes `prisma/schema.prisma`; restore SQLite with `npm run db:use:sqlite`.

## Production

- Set `NODE_ENV=production`, a strong `JWT_SECRET`, the production PostgreSQL `DATABASE_URL`, `DEV_MODE=false`, real SMS credentials, and production UPI settings.
- Never expose OTPs in production responses.
- The seed refuses to wipe production data unless `ALLOW_PROD_SEED=true` is explicitly set.
- Build with `npm run build` and run `npm start`, or use the provided container configuration.
- Configure HTTPS because production auth cookies are marked Secure.
