import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { getDashboardStats } from "../controllers/stats.controller.js";

const router = Router();

router.get("/dashboard", verifyJWT, getDashboardStats);

export default router;
