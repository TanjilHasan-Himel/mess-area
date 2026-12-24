import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyStudent } from "../middlewares/verifyRole.js";
import { getStudentHistory } from "../controllers/student.controller.js";

const router = Router();

router.get("/history", verifyJWT, verifyStudent, getStudentHistory);

export default router;
