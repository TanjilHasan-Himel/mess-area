import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyManager, verifyStudent } from "../middlewares/verifyRole.js";
import { validate } from "../middlewares/validate.js";
import {
  completeOnboardingSchema,
  managerOnboardingSchema,
  studentOnboardingSchema,
} from "../validators/onboarding.validator.js";
import {
  completeOnboarding,
  submitManagerOnboarding,
  submitStudentOnboarding,
} from "../controllers/onboarding.controller.js";

const router = Router();

router.post(
  "/complete",
  verifyJWT,
  validate(completeOnboardingSchema),
  completeOnboarding
);

router.post(
  "/student",
  verifyJWT,
  verifyStudent,
  validate(studentOnboardingSchema),
  submitStudentOnboarding
);

router.post(
  "/manager",
  verifyJWT,
  verifyManager,
  validate(managerOnboardingSchema),
  submitManagerOnboarding
);

export default router;
