import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyManager, verifyRole, verifyStudent } from "../middlewares/verifyRole.js";
import { validate } from "../middlewares/validate.js";
import {
  createBookingSchema,
  updateBookingStatusSchema,
} from "../validators/booking.validator.js";
import {
  cancelMyBooking,
  createBooking,
  deleteMyBooking,
  exportManagerMonthlyReport,
  getManagerBookings,
  getMyBookings,
  updateBookingStatus,
} from "../controllers/booking.controller.js";

const router = Router();

router.post("/", verifyJWT, verifyStudent, validate(createBookingSchema), createBooking);
router.get("/mine", verifyJWT, verifyStudent, getMyBookings);
router.get("/manager", verifyJWT, verifyManager, getManagerBookings);
router.get("/manager/report", verifyJWT, verifyManager, exportManagerMonthlyReport);

router.patch(
  "/:id/status",
  verifyJWT,
  verifyRole("manager", "admin"),
  validate(updateBookingStatusSchema),
  updateBookingStatus
);

router.patch("/:id/cancel", verifyJWT, verifyStudent, cancelMyBooking);
router.delete("/:id", verifyJWT, verifyStudent, deleteMyBooking);

export default router;
