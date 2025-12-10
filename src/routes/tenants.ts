import { Router } from "express";
import { z } from "zod";
import prisma from "../prisma";
import { PLAN_VALUES } from "../constants";

const router = Router();

const createTenantSchema = z.object({
  name: z.string().min(1),
  plan: z.enum(PLAN_VALUES).default("FREE"),
  admin: z.object({
    email: z.string().email(),
    name: z.string().min(1),
  }),
});

router.post("/", async (req, res, next) => {
  try {
    const payload = createTenantSchema.parse(req.body);
    const tenant = await prisma.tenant.create({
      data: {
        name: payload.name,
        plan: payload.plan,
        users: {
          create: {
            email: payload.admin.email,
            name: payload.admin.name,
            role: "ADMIN",
          },
        },
      },
      include: { users: true },
    });

    const adminUser = tenant.users.find(
      (user: (typeof tenant.users)[number]) => user.role === "ADMIN"
    );

    return res.status(201).json({
      tenant: {
        id: tenant.id,
        name: tenant.name,
        plan: tenant.plan,
      },
      adminUser,
      message: "Store the admin user ID and use it inside the X-User-Id header",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
});

export default router;
