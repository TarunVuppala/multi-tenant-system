import { Router } from "express";
import prisma from "../prisma";
import { requirePlan } from "../middleware/tenantContext";

const router = Router();

router.get("/summary", requirePlan("PRO"), async (req, res, next) => {
  try {
    const tenant = req.tenant!;

    const [materialCount, stockAggregate, groupedTransactions] = await Promise.all([
      prisma.material.count({ where: { tenantId: tenant.id, deletedAt: null } }),
      prisma.material.aggregate({
        where: { tenantId: tenant.id, deletedAt: null },
        _sum: { currentStock: true },
      }),
      prisma.transaction.groupBy({
        by: ["type"],
        where: { tenantId: tenant.id },
        _sum: { quantity: true },
      }),
    ]);

    type GroupedTxnRow = (typeof groupedTransactions)[number];

    const totals: Record<string, number> = { IN: 0, OUT: 0 };
    groupedTransactions.forEach((row: GroupedTxnRow) => {
      totals[row.type] = row._sum.quantity ?? 0;
    });

    return res.json({
      materials: materialCount,
      totalStockOnHand: stockAggregate._sum.currentStock ?? 0,
      totalInQuantity: totals.IN ?? 0,
      totalOutQuantity: totals.OUT ?? 0,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
