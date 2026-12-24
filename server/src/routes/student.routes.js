import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyStudent } from "../middlewares/verifyRole.js";
import { validate } from "../middlewares/validate.js";
import { studentProfileUpdateSchema } from "../validators/onboarding.validator.js";
import {
  getStudentHistory,
  updateMyStudentProfile,
} from "../controllers/student.controller.js";

const router = Router();

router.get("/history", verifyJWT, verifyStudent, getStudentHistory);
router.patch(
  "/profile",
  verifyJWT,
  verifyStudent,
  validate(studentProfileUpdateSchema),
  updateMyStudentProfile
);

export default router;
