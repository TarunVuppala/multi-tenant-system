import { Router } from "express";
import { z } from "zod";
import prisma from "../prisma";
import { requireRoles } from "../middleware/tenantContext";
import { FREE_PLAN_MATERIAL_LIMIT, TRANSACTION_TYPES } from "../constants";

const router = Router();

const createMaterialSchema = z.object({
  name: z.string().min(1),
  unit: z.string().min(1),
});

router.post(
  "/",
  requireRoles(["ADMIN"]),
  async (req, res, next) => {
    try {
      const payload = createMaterialSchema.parse(req.body);
      const tenant = req.tenant!;

      if (tenant.plan === "FREE") {
        const existingCount = await prisma.material.count({
          where: { tenantId: tenant.id, deletedAt: null },
        });
        if (existingCount >= FREE_PLAN_MATERIAL_LIMIT) {
          return res.status(400).json({
            message: `FREE plan allows at most ${FREE_PLAN_MATERIAL_LIMIT} active materials`,
          });
        }
      }

      const material = await prisma.material.create({
        data: {
          tenantId: tenant.id,
          name: payload.name,
          unit: payload.unit,
        },
      });

      return res.status(201).json({ material });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.message });
      }
      return next(error);
    }
  }
);

const listMaterialsQuery = z.object({
  name: z.string().optional(),
  unit: z.string().optional(),
});

router.get("/", async (req, res, next) => {
  try {
    const filters = listMaterialsQuery.parse(req.query);
    const tenant = req.tenant!;

    const materials = await prisma.material.findMany({
      where: {
        tenantId: tenant.id,
        deletedAt: null,
        ...(filters.name ? { name: { contains: filters.name } } : {}),
        ...(filters.unit ? { unit: { contains: filters.unit } } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ materials });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const tenant = req.tenant!;
    const material = await prisma.material.findFirst({
      where: { id: req.params.id, tenantId: tenant.id, deletedAt: null },
      include: { transactions: { orderBy: { createdAt: "desc" } } },
    });

    if (!material) {
      return res.status(404).json({ message: "Material not found" });
    }

    return res.json({ material });
  } catch (error) {
    return next(error);
  }
});

const transactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  quantity: z.coerce.number().positive(),
});

router.post(
  "/:id/transactions",
  requireRoles(["ADMIN"]),
  async (req, res, next) => {
    try {
      const payload = transactionSchema.parse(req.body);
      const tenant = req.tenant!;
      const materialId = req.params.id;

      const result = await prisma.$transaction(async (tx) => {
        const transactionalClient = tx as typeof prisma;
        const material = await transactionalClient.material.findFirst({
          where: { id: materialId, tenantId: tenant.id, deletedAt: null },
        });

        if (!material) {
          throw new Error("NOT_FOUND");
        }

        const nextStock =
          payload.type === "IN"
            ? material.currentStock + payload.quantity
            : material.currentStock - payload.quantity;

        if (nextStock < 0) {
          throw new Error("INSUFFICIENT_STOCK");
        }

        const transaction = await transactionalClient.transaction.create({
          data: {
            tenantId: tenant.id,
            materialId: material.id,
            quantity: payload.quantity,
            type: payload.type,
          },
        });

        const updatedMaterial = await transactionalClient.material.update({
          where: { id: material.id },
          data: { currentStock: nextStock },
        });

        return { transaction, material: updatedMaterial };
      });

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.message });
      }

      if (error instanceof Error) {
        if (error.message === "NOT_FOUND") {
          return res.status(404).json({ message: "Material not found" });
        }
        if (error.message === "INSUFFICIENT_STOCK") {
          return res.status(400).json({ message: "Insufficient stock for OUT transaction" });
        }
      }

      return next(error);
    }
  }
);

router.delete(
  "/:id",
  requireRoles(["ADMIN"]),
  async (req, res, next) => {
    try {
      const tenant = req.tenant!;
      const material = await prisma.material.findFirst({
        where: { id: req.params.id, tenantId: tenant.id, deletedAt: null },
      });

      if (!material) {
        return res.status(404).json({ message: "Material not found" });
      }

      await prisma.material.update({
        where: { id: material.id },
        data: { deletedAt: new Date() },
      });

      return res.status(204).send();
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
