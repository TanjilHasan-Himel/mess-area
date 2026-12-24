import { Router } from "express";
import rateLimit from "express-rate-limit";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { validate } from "../middlewares/validate.js";
import {
  googleAuthSchema,
  loginSchema,
  registerSchema,
} from "../validators/auth.validator.js";
import {
  getMe,
  googleLogin,
  login,
  logout,
  register,
} from "../controllers/auth.controller.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many auth attempts. Please wait a few minutes." },
});

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/google", authLimiter, validate(googleAuthSchema), googleLogin);
router.post("/logout", logout);
router.get("/me", verifyJWT, getMe);

export default router;
