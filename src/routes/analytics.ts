import { Router } from "express";

const router = Router();

router.get("/summary", (_req, res) => res.json({}));

export default router;
