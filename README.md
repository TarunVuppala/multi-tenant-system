# Carboledger – Multi-Tenant Material Inventory API

A Node.js + Express backend that demonstrates tenant-aware data isolation, RBAC, and plan-based feature gating for a material inventory system.

## Tech Stack

- **Runtime**: Node.js (TypeScript, Express 5)
- **Database**: PostgreSQL (developed + tested against Supabase)
- **ORM**: Prisma 5 (string-backed enums for portability)
- **Validation**: Zod

## Multi-Tenant Design Highlights

- **Tenant identification**: All tenant-scoped APIs expect `X-Tenant-Id` and `X-User-Id` headers. A middleware loads the tenant & user and attaches them to the request.
- **Row-level isolation**: Every query/mutation pins `tenantId` and filters out soft-deleted rows, ensuring a tenant can only see its own data.
- **RBAC**: Users have roles (`ADMIN`, `USER`). Actions such as creating materials/users, posting transactions, deleting materials are restricted to admins.
- **Plan enforcement**:
  - FREE tenants can keep up to 5 active materials; PRO tenants have no limit.
  - `GET /analytics/summary` is available only to PRO tenants.
- **Plan-specific behavior**: Search & filtering on materials, stock analytics, and soft deletes demonstrate tenant-level feature toggles.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Then paste your Supabase connection string into `DATABASE_URL`. A typical value looks like:
   ```
   postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres?schema=public&sslmode=require
   ```

### Connecting to Supabase Postgres

1. In Supabase, open **Project Settings → Database → Connection string → URI**.
2. Copy the `psql` URI, replace `<your-password>` with the database password you set when creating the project, and append `?schema=public&sslmode=require` (Supabase requires TLS).
3. (Optional) If you prefer limiting Prisma migrations locally, point `DATABASE_URL` to a local Postgres instance and run `npx prisma migrate deploy` against Supabase only in CI/prod.

3. **Apply migrations**
   ```bash
   npm run prisma:migrate
   ```

4. **(Optional) Seed sample tenants/users**
   ```bash
   npm run seed
   ```

5. **Start the API**
   ```bash
   npm run dev
   # or build + run
   npm run build && npm start
   ```

## Usage Cheat Sheet

### Tenant bootstrap

`POST /tenants`
```json
{
  "name": "Nova Metals",
  "plan": "PRO",
  "admin": { "email": "ops@nova.io", "name": "Ops Admin" }
}
```
Response contains the new tenant id and default admin user id. Use those IDs in the headers for subsequent calls.

### Required headers for tenant routes

```
X-Tenant-Id: <tenant-id>
X-User-Id: <user-id>
```

### Core endpoints

| Method & Path | Description | Notes |
| --- | --- | --- |
| `POST /users` | Create tenant users | Admin only; specify `role`.
| `GET /users` | List tenant users | All authenticated users.
| `POST /materials` | Create materials | Admin only; FREE plan capped at 5 active materials.
| `GET /materials` | Search materials | Supports `?name=` and `?unit=` filters; omits soft-deleted rows.
| `GET /materials/:id` | Material detail + transactions | Ensures tenant ownership.
| `POST /materials/:id/transactions` | Add stock movements | Admin only; `type` in `IN/OUT`; prevents negative stock.
| `DELETE /materials/:id` | Soft delete a material | Admin only; hides material from future queries.
| `GET /analytics/summary` | Per-tenant counts/stock totals | PRO-only endpoint.

## Project Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Nodemon-style TypeScript dev server |
| `npm run build` / `npm start` | Compile to `dist/` and run |
| `npm run prisma:migrate` | Apply Prisma migrations |
| `npm run prisma:generate` | Re-generate Prisma Client |
| `npm run seed` | Reset + seed the Supabase Postgres DB with FREE/PRO tenants (dangerous on shared env!) |

## Testing the Flow Quickly

1. Create a tenant (`POST /tenants`).
2. Copy the returned tenant/admin IDs.
3. Add the admin ID to `X-User-Id` and tenant ID to `X-Tenant-Id` headers.
4. Create materials (`POST /materials`). FREE tenants will be blocked after 5 materials.
5. Record transactions via `POST /materials/:id/transactions`.
6. Fetch analytics with `GET /analytics/summary` (PRO only).

## Notes & Trade-Offs

- Prisma uses string columns for plan/role/type so the schema stays portable across Postgres vendors (including Supabase). The TypeScript layer enforces enum-like behavior.
- Authentication is intentionally simplified (headers carry IDs). In production you would issue signed tokens instead.
- All scripts now target Postgres/Supabase directly. If you want a purely local workflow, run a local Postgres container and update `DATABASE_URL` before executing migrations or seeds.
