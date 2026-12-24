import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyStudent } from "../middlewares/verifyRole.js";
import { getMyFavorites, toggleFavorite } from "../controllers/favorite.controller.js";

const router = Router();

router.use(verifyJWT, verifyStudent);

router.get("/", getMyFavorites);
router.post("/:seatId/toggle", toggleFavorite);

export default router;
