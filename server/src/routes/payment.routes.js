import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { verifyStudent } from "../middlewares/verifyRole.js";
import {
  getPaymentReceipt,
  initiatePayment,
  sslFailOrCancel,
  sslIpn,
  sslSuccess,
} from "../controllers/payment.controller.js";

const router = Router();

router.post("/checkout", verifyJWT, verifyStudent, initiatePayment);
router.get("/receipt/:tranId", verifyJWT, getPaymentReceipt);

// Public SSLCommerz callbacks (verified server-side against Validation API)
router.post("/ssl/success", sslSuccess);
router.post("/ssl/fail", sslFailOrCancel("failed"));
router.post("/ssl/cancel", sslFailOrCancel("cancelled"));
router.post("/ssl/ipn", sslIpn);

export default router;
