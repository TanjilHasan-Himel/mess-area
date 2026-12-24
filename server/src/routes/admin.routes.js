import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyAdmin } from "../middlewares/verifyRole.js";
import {
  getAllHostels,
  getAllPayments,
  getAllUsers,
  updateUserAccess,
  verifyHostel,
} from "../controllers/admin.controller.js";

const router = Router();

router.use(verifyJWT, verifyAdmin);

router.get("/users", getAllUsers);
router.patch("/users/:id", updateUserAccess);
router.get("/hostels", getAllHostels);
router.patch("/hostels/:id/verify", verifyHostel);
router.get("/payments", getAllPayments);

export default router;
