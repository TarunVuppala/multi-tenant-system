import { NextFunction, Request, Response } from "express";

export const TENANT_HEADER = "x-tenant-id";
export const USER_HEADER = "x-user-id";

export const tenantLoader = (req: Request, res: Response, next: NextFunction) => {
  const tenantId = req.header(TENANT_HEADER);
  if (!tenantId) {
    return res.status(400).json({ message: `Missing ${TENANT_HEADER} header` });
  }

  req.tenant = { id: tenantId };
  return next();
};

export const userLoader = (req: Request, res: Response, next: NextFunction) => {
  const userId = req.header(USER_HEADER);
  if (!userId) {
    return res.status(400).json({ message: `Missing ${USER_HEADER} header` });
  }

  req.authUser = { id: userId };
  return next();
};

export const requireRoles = () => (_req: Request, _res: Response, next: NextFunction) => next();
export const requirePlan = () => (_req: Request, _res: Response, next: NextFunction) => next();
