import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyManager, verifyStudent } from "../middlewares/verifyRole.js";
import { validate } from "../middlewares/validate.js";
import {
  createSeatSchema,
  seatQuerySchema,
  updateSeatSchema,
} from "../validators/seat.validator.js";
import {
  createSeat,
  deleteSeat,
  getMySeats,
  getNearbySeats,
  getSeatById,
  searchSeats,
  updateSeat,
} from "../controllers/seat.controller.js";

const router = Router();

router.get("/", validate(seatQuerySchema, "query"), searchSeats);
router.get("/nearby", verifyJWT, verifyStudent, getNearbySeats);
router.get("/mine", verifyJWT, verifyManager, getMySeats);
router.get("/:id", getSeatById);

router.post("/", verifyJWT, verifyManager, validate(createSeatSchema), createSeat);
router.patch("/:id", verifyJWT, verifyManager, validate(updateSeatSchema), updateSeat);
router.delete("/:id", verifyJWT, verifyManager, deleteSeat);

export default router;
