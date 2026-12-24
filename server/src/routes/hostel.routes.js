import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyManager } from "../middlewares/verifyRole.js";
import { validate } from "../middlewares/validate.js";
import { managerOnboardingSchema } from "../validators/onboarding.validator.js";
import {
  getLocations,
  getMyHostel,
  listVerifiedHostels,
  updateMyHostel,
} from "../controllers/hostel.controller.js";

const router = Router();

router.get("/", listVerifiedHostels);
router.get("/locations", getLocations);
router.get("/mine", verifyJWT, verifyManager, getMyHostel);
router.patch(
  "/mine",
  verifyJWT,
  verifyManager,
  validate(managerOnboardingSchema),
  updateMyHostel
);

export default router;
