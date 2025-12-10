import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { TRANSACTION_TYPES } from "../src/constants";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for seeding");
}

const prisma = new PrismaClient({});

async function main() {
  console.log("Resetting database...");
  await prisma.$transaction([
    prisma.transaction.deleteMany(),
    prisma.material.deleteMany(),
    prisma.user.deleteMany(),
    prisma.tenant.deleteMany(),
  ]);

  const freeTenant = await prisma.tenant.create({
    data: {
      name: "Acme Plastics",
      plan: "FREE",
    },
  });

  const proTenant = await prisma.tenant.create({
    data: {
      name: "Nova Metals",
      plan: "PRO",
    },
  });

  const [freeAdmin, freeUser] = await Promise.all([
    prisma.user.create({
      data: {
        tenantId: freeTenant.id,
        email: "acme.admin@example.com",
        name: "Acme Admin",
        role: "ADMIN",
      },
    }),
    prisma.user.create({
      data: {
        tenantId: freeTenant.id,
        email: "acme.user@example.com",
        name: "Acme User",
        role: "USER",
      },
    }),
  ]);

  const [proAdmin, proUser] = await Promise.all([
    prisma.user.create({
      data: {
        tenantId: proTenant.id,
        email: "nova.admin@example.com",
        name: "Nova Admin",
        role: "ADMIN",
      },
    }),
    prisma.user.create({
      data: {
        tenantId: proTenant.id,
        email: "nova.user@example.com",
        name: "Nova User",
        role: "USER",
      },
    }),
  ]);

  const [freeMaterial, proMaterial] = await Promise.all([
    prisma.material.create({
      data: {
        tenantId: freeTenant.id,
        name: "Recycled Plastic Pellets",
        unit: "kg",
        currentStock: 200,
      },
    }),
    prisma.material.create({
      data: {
        tenantId: proTenant.id,
        name: "High Grade Steel",
        unit: "kg",
        currentStock: 0,
      },
    }),
  ]);

  await prisma.transaction.create({
    data: {
      tenantId: proTenant.id,
      materialId: proMaterial.id,
      type: TRANSACTION_TYPES[0],
      quantity: 800,
    },
  });

  await prisma.material.update({
    where: { id: proMaterial.id },
    data: { currentStock: 800 },
  });

  console.log("Seed completed");
  console.log("FREE tenant:", freeTenant.id, "admin:", freeAdmin.id, "user:", freeUser.id);
  console.log("PRO tenant:", proTenant.id, "admin:", proAdmin.id, "user:", proUser.id);
  console.log("Sample material IDs", { freeMaterial: freeMaterial.id, proMaterial: proMaterial.id });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
