import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyRole } from "../middlewares/verifyRole.js";
import { uploadImage, uploadMiddleware } from "../controllers/upload.controller.js";

const router = Router();

router.post(
  "/image",
  verifyJWT,
  verifyRole("student", "manager", "admin"),
  uploadMiddleware,
  uploadImage
);

export default router;
