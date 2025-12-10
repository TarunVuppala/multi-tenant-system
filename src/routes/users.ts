import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import prisma from "../prisma";
import { requireRoles } from "../middleware/tenantContext";
import { USER_ROLES } from "../constants";

const router = Router();

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(USER_ROLES).default("USER"),
});

router.post(
  "/",
  requireRoles(["ADMIN"]),
  async (req, res, next) => {
    try {
      const payload = createUserSchema.parse(req.body);
      const tenant = req.tenant!;

      const user = await prisma.user.create({
        data: {
          tenantId: tenant.id,
          email: payload.email,
          name: payload.name,
          role: payload.role,
        },
      });

      return res.status(201).json({ user });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.message });
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ message: "Email already exists for this tenant" });
      }

      return next(error);
    }
  }
);

router.get("/", async (req, res, next) => {
  try {
    const tenant = req.tenant!;
    const users = await prisma.user.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    return res.json({ users });
  } catch (error) {
    return next(error);
  }
});

export default router;
