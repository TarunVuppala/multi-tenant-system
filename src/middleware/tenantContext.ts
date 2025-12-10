import { NextFunction, Request, Response } from "express";
import { PlanValue, UserRoleValue } from "../constants";
import prisma from "../prisma";

export const TENANT_HEADER = "x-tenant-id";
export const USER_HEADER = "x-user-id";

export const tenantLoader = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.header(TENANT_HEADER);
    if (!tenantId) {
      return res
        .status(400)
        .json({ message: `Missing ${TENANT_HEADER} header for tenant scoped route` });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    req.tenant = tenant;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const userLoader = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenant) {
      return res.status(500).json({ message: "Tenant context missing" });
    }

    const userId = req.header(USER_HEADER);
    if (!userId) {
      return res
        .status(400)
        .json({ message: `Missing ${USER_HEADER} header for authenticated route` });
    }

    const user = await prisma.user.findFirst({
      where: { id: userId, tenantId: req.tenant.id },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found for tenant" });
    }

    req.authUser = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireRoles = (roles: UserRoleValue[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ message: "User context missing" });
    }

    if (!roles.includes(req.authUser.role as UserRoleValue)) {
      return res.status(403).json({ message: "Insufficient role to perform action" });
    }

    return next();
  };

export const requirePlan = (plan: PlanValue) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.tenant) {
      return res.status(500).json({ message: "Tenant context missing" });
    }

    if ((req.tenant.plan as PlanValue) !== plan) {
      return res.status(403).json({ message: `This endpoint requires the ${plan} plan` });
    }

    return next();
  };
