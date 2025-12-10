import { Router } from "express";

const router = Router();

router.get("/", (_req, res) => res.json({ tenants: [] }));

export default router;
